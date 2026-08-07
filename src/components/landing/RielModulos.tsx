"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, lerp, scrollState, smoothstep } from "./scrollState";
import { T } from "./textos";
import { CLIPS_POR_MODULO, CLIP_CTA, ajustesModulos, ajustesCta, esMobil, RELACION,
         alinearColumnas, reiniciarAjustes } from "./videos";
import VideoCard from "./VideoCard";
import TextoEditable, { TextoT } from "./TextoEditable";
import PanelFlotante from "./PanelFlotante";
import { CAMPOS_MODULO, Sliders } from "./camposEdicion";
import { useEdicion } from "./edicion";

/* ---------------------------------------------------------------- datos --- */

export type Modulo = {
  tag: string;
  nombre: string;
  texto: string;
  bullets: string[];
  c1: string;
  c2: string;
};

/** Paleta por módulo; el copy vive en textos.ts. */
const COLORES = [
  { c1: "#12306b", c2: "#5b8cff" }, { c1: "#0d3f4a", c2: "#7ee3c6" },
  { c1: "#1a3a5e", c2: "#8ab4ff" }, { c1: "#4a3a12", c2: "#ffb547" },
  { c1: "#4a2a5e", c2: "#c08cff" }, { c1: "#12306b", c2: "#5b8cff" },
  { c1: "#5e3a1a", c2: "#ffb865" }, { c1: "#0d3f4a", c2: "#7ee3c6" },
];

/** Se arma en cada render: si fuera una constante, quedaría con una copia de
 *  los textos hecha al importar y las ediciones no se verían. */
export const modulos = (): Modulo[] =>
  T.modulos.map((m, i) => ({ ...m, ...COLORES[i] }));

/* ------------------------------------------------------------ constantes --- */

const TRANSITO = 0.35;
const ALTO_VH = 1.7;
/** Viaje vertical del texto al entrar/salir, en vh. El resto del encuadre
 *  (ancho de card, offsets, ancho de texto) vive en `ajustesModulos`. */
const VIAJE_TEXTO = 10;
/** Las columnas cambian cada DOS módulos: D D · I I · D D · I I */
const lado = (i: number) => (Math.floor(i / 2) % 2 === 0 ? 1 : -1);
/** Cruza de columna → gira y viaja. Se queda del mismo lado → se desliza. */
const tipo = (i: number) =>
  lado(i) !== lado(Math.min(i + 1, T.modulos.length - 1)) ? "giro" : "desliza";

const campana = (t: number) => Math.sin(clamp(t) * Math.PI);

/* --------------------------------------------------------------- piezas --- */

/** Agarradera de arrastre. Se muestra solo en modo edición. */
function Mango({ onArrastrar, etiqueta, style }: {
  onArrastrar: (e: React.PointerEvent) => void;
  etiqueta: string;
  style?: React.CSSProperties;
}) {
  return (
    <button
      onPointerDown={onArrastrar}
      onDoubleClick={(e) => e.stopPropagation()}
      title={etiqueta}
      className="absolute z-20 flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold text-white shadow-lg"
      style={{ background: "var(--accent)", cursor: "grab", pointerEvents: "auto", ...style }}
    >
      <span style={{ letterSpacing: -1 }}>⠿</span>
      {etiqueta}
    </button>
  );
}

function Placeholder({ m }: { m: Modulo }) {
  return (
    <div className="flex h-full w-full flex-col"
         style={{ background: `linear-gradient(150deg, ${m.c1}, #0a0f1e 72%)` }}>
      <div className="flex h-7 flex-none items-center gap-1.5 border-b border-[var(--border)] bg-white/5 px-3">
        {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-white/25" />)}
      </div>
      <div className="grid flex-1 place-content-center gap-3 text-center">
        <span className="mono text-[11px] uppercase tracking-[.18em]" style={{ color: m.c2 }}>{m.tag}</span>
        <span className="font-display text-3xl">{m.nombre}</span>
        <div className="mt-1 flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-9 rounded-full bg-white/25" />)}
        </div>
      </div>
    </div>
  );
}

function Cara({ m, idx, atras, activo, onCambiar }: {
  m: Modulo; idx: number; atras?: boolean;
  activo?: number; onCambiar?: (i: number) => void;
}) {
  const clips = CLIPS_POR_MODULO[idx] ?? [];
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0a0f1e]"
      style={{
        backfaceVisibility: "hidden",
        transform: atras ? "rotateY(180deg)" : undefined,
        boxShadow: "0 40px 90px rgba(0,0,0,.55)",
      }}
    >
      {clips.length
        ? <VideoCard clips={clips} color={m.c2} etiqueta={m.tag} activo={activo} onCambiar={onCambiar} />
        : <Placeholder m={m} />}
    </div>
  );
}

/* ------------------------------------------------------------ componente --- */

export default function RielModulos() {
  const railRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hojaRef = useRef<HTMLDivElement>(null);
  const textosRef = useRef<(HTMLDivElement | null)[]>([]);

  // Cara A = módulos PARES, cara B = IMPARES. Derivado del scroll, sin estado
  // acumulado: así no se desincroniza al volver hacia arriba.
  const [caras, setCaras] = useState<[number, number]>([0, 1]);
  // Qué clip mira cada módulo: el texto de al lado lo acompaña.
  const [activos, setActivos] = useState<number[]>(() => T.modulos.map(() => 0));
  const cambiarClip = (mod: number, i: number) =>
    setActivos((prev) => { const n = [...prev]; n[mod] = i; return n; });
  // Espejo para el loop de rAF, que no debe re-suscribirse en cada cambio.
  const activosRef = useRef(activos);
  activosRef.current = activos;
  const [simple, setSimple] = useState(false);
  const editando = useEdicion();
  const [panel, setPanel] = useState<number | null>(null);
  // Módulo que se está viendo, para saber a quién aplicarle el arrastre.
  const idxRef = useRef(0);
  const arrastreRef = useRef(false);

  const guardarTextos = () => {
    try { localStorage.setItem("textosLanding", JSON.stringify(T)); } catch { /* bloqueado */ }
    window.dispatchEvent(new Event("textos-cambiaron"));
  };
  /** Lo escrito va al clip activo si lo hay; si no, al módulo. */
  const escribir = (i: number, campo: "titulo" | "texto") => (v: string) => {
    const cl = CLIPS_POR_MODULO[i]?.[activos[i]];
    if (cl) { cl[campo] = v || undefined; guardarAjustes(); }
    else { T.modulos[i][campo === "titulo" ? "nombre" : "texto"] = v; guardarTextos(); }
  };

  const guardarAjustes = () => {
    try {
      localStorage.setItem("videosLanding", JSON.stringify({
        modulos: CLIPS_POR_MODULO, cta: CLIP_CTA,
        ajustes: ajustesModulos, cta2: ajustesCta,
      }));
    } catch { /* localStorage bloqueado */ }
    window.dispatchEvent(new Event("videos-cambiaron"));
  };

  /** Arrastrar el texto mueve el de todos los módulos de esa columna. */
  const arrancarArrastreTexto = (j: number) => (e: React.PointerEvent) => {
    if (!editando) return;
    e.preventDefault();
    e.stopPropagation();
    const grupo = MODULOS.map((_, i) => i).filter((i) => lado(i) === lado(j));
    const mover = (ev: PointerEvent) => {
      const dx = (ev.movementX / window.innerWidth) * 100;
      const dy = (ev.movementY / window.innerHeight) * 100;
      const r = (v: number) => Math.round(v * 10) / 10;
      for (const i of grupo) {
        const A = ajustesModulos[i];
        A.textoX = r(A.textoX + dx); A.textoY = r(A.textoY + dy);
      }
      guardarAjustes();
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };

  /** Manijas de las esquinas: cambian el ancho de todas las cards del lado. */
  const arrancarResize = (e: React.PointerEvent) => {
    if (!editando) return;
    e.preventDefault();
    e.stopPropagation();
    const j = idxRef.current;
    const grupo = MODULOS.map((_, i) => i).filter((i) => lado(i) === lado(j));
    const mb = esMobil(CLIPS_POR_MODULO[j]?.[activosRef.current[j] ?? 0]);
    const mover = (ev: PointerEvent) => {
      // La card crece desde el centro: el gesto cuenta doble.
      const d = (ev.movementX / window.innerWidth) * 200;
      const lim = (v: number, a: number, b: number) =>
        Math.round(Math.max(a, Math.min(b, v)) * 10) / 10;
      for (const i of grupo) {
        const A = ajustesModulos[i];
        // Se toca el ancho de la forma que se está viendo; la otra queda como
        // estaba, porque una card de teléfono no tiene el ancho de una apaisada.
        if (mb) A.anchoMobil = lim(A.anchoMobil + d, 8, 45);
        else A.ancho = lim(A.ancho + d, 20, 82);
      }
      guardarAjustes();
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };

  /** Arrastrar la card mueve el offset del módulo que se está viendo. */
  const arrancarArrastre = (e: React.PointerEvent) => {
    if (!editando) return;
    e.preventDefault();
    arrastreRef.current = false;
    const j = idxRef.current;
    // Todos los módulos de ESE lado se mueven igual: las cards de una columna
    // tienen que quedar alineadas entre sí.
    const grupo = MODULOS.map((_, i) => i).filter((i) => lado(i) === lado(j));
    const mover = (ev: PointerEvent) => {
      arrastreRef.current = true;
      const dx = (ev.movementX / window.innerWidth) * 100;
      const dy = (ev.movementY / window.innerHeight) * 100;
      const r = (v: number) => Math.round(v * 10) / 10;
      for (const i of grupo) {
        const A = ajustesModulos[i];
        A.offsetX = r(A.offsetX + dx); A.offsetY = r(A.offsetY + dy);
        A.offsetXMobil = r(A.offsetXMobil + dx); A.offsetYMobil = r(A.offsetYMobil + dy);
      }
      guardarAjustes();
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      // Un clic sin desplazamiento abre el panel de ese módulo.
      if (!arrastreRef.current) setPanel(j);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };

  useEffect(() => {
    const angosto = window.innerWidth < 768;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSimple(angosto || reduce);
  }, []);

  useEffect(() => {
    if (simple) return;
    let raf = 0;
    let ultA = -1, ultB = -1;

    const loop = () => {
      const rail = railRef.current, hoja = hojaRef.current, stage = stageRef.current;
      if (!rail || !hoja || !stage) { raf = requestAnimationFrame(loop); return; }

      const n = T.modulos.length;
      const vh = window.innerHeight, vw = window.innerWidth;
      const alto = vh * ALTO_VH;
      const y = window.scrollY + vh * 0.5 - rail.offsetTop;
      const fin = alto * n;

      // La villa 3D se retira antes de la primera card y vuelve al salir.
      scrollState.ocultar3D =
        smoothstep(y, -vh * 0.6, vh * 0.15) * (1 - smoothstep(y, fin - vh * 0.5, fin + vh * 0.2));

      const entrada = smoothstep(y, -vh * 0.55, -vh * 0.05);
      const salidaFin = 1 - smoothstep(y, fin - vh * 0.2, fin + vh * 0.4);
      const dentro = y > -vh * 0.6 && y < fin + vh * 0.5;

      stage.style.opacity = String(entrada * salidaFin);
      stage.style.visibility = dentro ? "visible" : "hidden";
      if (!dentro) { raf = requestAnimationFrame(loop); return; }

      const u = clamp(y / alto, 0, n - 0.001);
      const idx = Math.floor(u);
      idxRef.current = idx;
      const frac = u - idx;
      const t = idx >= n - 1 ? 0 : smoothstep(frac, 1 - TRANSITO, 1);

      // Asignación determinista de módulos a caras.
      const vecino = idx < n - 1 ? idx + 1 : Math.max(idx - 1, 0);
      const a = idx % 2 === 0 ? idx : vecino;
      const b = idx % 2 === 0 ? vecino : idx;
      if (a !== ultA || b !== ultB) { ultA = a; ultB = b; setCaras([a, b]); }

      // --- TEXTOS: mismo reloj que la card, nunca desfasados ---------------
      const D = (VIAJE_TEXTO * vh) / 100;
      for (let j = 0; j < n; j++) {
        const el = textosRef.current[j];
        if (!el) continue;
        let dy = 0, op = 0;
        if (j === idx) { dy = -D * t; op = 1 - t; }
        else if (j === idx + 1) { dy = D * (1 - t); op = t; }
        // El texto va del lado OPUESTO a la card: card a la derecha (lado>0)
        // ⇒ texto a la izquierda, y ahí manda `textoXIzq`.
        const txtIzq = lado(j) > 0;
        const mb = esMobil(CLIPS_POR_MODULO[j]?.[activosRef.current[j] ?? 0]);
        const Aj = ajustesModulos[j] ?? ajustesModulos[0];
        // La POSICIÓN del texto es una sola, apaisado o vertical: si cada
        // formato tuviera la suya, los bloques de una misma columna quedarían
        // desalineados al scrollear. El ancho y el tamaño sí son propios,
        // porque una card angosta deja otro espacio libre.
        const dx = (Aj.textoX * vw) / 100;
        el.style.width = `min(${mb ? Aj.anchoTextoMobil : Aj.anchoTexto}vw, 560px)`;
        // La escala va como variable CSS: los tamaños del texto la multiplican,
        // así se agranda el bloque entero sin tocar cada regla.
        el.style.setProperty("--escala-txt", String(mb ? Aj.escalaTextoMobil : Aj.escalaTexto));
        el.style.opacity = String(op * entrada * salidaFin);
        el.style.transform =
          `translate(${dx}px, calc(-50% + ${dy + (Aj.textoY * vh) / 100}px))`;
        el.style.visibility = op < 0.01 ? "hidden" : "visible";
        el.style.left = txtIzq ? "5vw" : "auto";
        el.style.right = txtIzq ? "auto" : "5vw";
      }

      // --- Trayectoria de la card ------------------------------------------
      const desde = lado(idx);
      const hasta = lado(Math.min(idx + 1, n - 1));
      let semi = hoja.offsetWidth / 2;
      const col = (v: number) => v * Math.max(0, Math.min(vw * 0.23, vw * 0.5 - semi - 16));
      const fuera = (v: number) => v * (vw * 0.5 + semi + 60);

      let x: number, tGiro: number, c: number;
      if (tipo(idx) === "giro") {
        x = lerp(col(desde), col(hasta), t);
        tGiro = t;
        c = campana(t);
      } else {
        // Sale de pantalla y vuelve: el giro ocurre AFUERA, invisible.
        x = t < 0.5
          ? lerp(col(desde), fuera(desde), smoothstep(t * 2, 0, 1))
          : lerp(fuera(hasta), col(hasta), smoothstep((t - 0.5) * 2, 0, 1));
        tGiro = smoothstep(t, 0.34, 0.66);
        c = 0;
      }

      // Forma de la card: apaisada o teléfono, según el clip activo. Se
      // interpola con el mismo `t` del tránsito, así el cambio de proporción
      // ocurre mientras la hoja está de canto y no se ve.
      const mobilDe = (j: number) => esMobil(CLIPS_POR_MODULO[j]?.[activosRef.current[j] ?? 0]);
      const ajDe = (j: number) => ajustesModulos[j] ?? ajustesModulos[0];
      const anchoDe = (j: number) => (mobilDe(j) ? ajDe(j).anchoMobil : ajDe(j).ancho);
      const relDe = (j: number) => (mobilDe(j) ? RELACION.mobil : RELACION.desktop);
      const jSig = Math.min(idx + 1, n - 1);
      hoja.style.width = `${lerp(anchoDe(idx), anchoDe(jSig), t)}vw`;
      hoja.style.aspectRatio = String(lerp(relDe(idx), relDe(jSig), t));

      // Corrimiento propio de cada columna, interpolado durante el tránsito.
      const offDe = (j: number) =>
        ((mobilDe(j) ? ajDe(j).offsetXMobil : ajDe(j).offsetX) * vw) / 100;
      const offYDe = (j: number) =>
        ((mobilDe(j) ? ajDe(j).offsetYMobil : ajDe(j).offsetY) * vh) / 100;
      const desliz = (1 - entrada) * (vw * 0.62)
        + lerp(offDe(idx), offDe(jSig), t);
      const giro = idx * 180 + tGiro * 180;
      semi = hoja.offsetWidth / 2;   // el ancho cambió recién
      const rz = c * 7 * (hasta > desde ? 1 : -1);

      hoja.style.transform =
        `translate3d(${x - semi + desliz}px, ${-hoja.offsetHeight / 2 + lerp(offYDe(idx), offYDe(jSig), t)}px, 0) ` +
        `translateZ(${c * 260}px) rotateX(${c * 14}deg) rotateZ(${rz}deg) ` +
        `rotateY(${giro}deg) scale(${1 - c * 0.06})`;

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [simple]);

  /* --- Mobile / motion reducido: apilado, sin 3D --------------------- */
  const MODULOS = modulos();
  if (simple) {
    return (
      <div className="relative mx-auto max-w-2xl px-6 py-24">
        {MODULOS.map((m, i) => (
          <section key={m.nombre} className="py-14">
            <div className="mb-6 aspect-video overflow-hidden rounded-2xl border border-[var(--border)]">
              {(CLIPS_POR_MODULO[i] ?? []).length
                ? <VideoCard clips={CLIPS_POR_MODULO[i]} color={m.c2} etiqueta={m.tag} />
                : <Placeholder m={m} />}
            </div>
            <span className="mono text-[11px] uppercase tracking-[.18em]" style={{ color: "var(--accent)" }}>{m.tag}</span>
            <h2 className="mt-2 font-display text-3xl">{m.nombre}</h2>
            <p className="mt-3 text-[var(--muted)]">{m.texto}</p>
          </section>
        ))}
      </div>
    );
  }

  return (
    <>
      {/* Escenario fijo: card + textos, todos con el mismo reloj. */}
      <div ref={stageRef} className="fixed inset-0 z-20 overflow-hidden"
           style={{ perspective: 1600, opacity: 0, visibility: "hidden",
                    pointerEvents: editando ? "auto" : "none" }}>
        {MODULOS.map((m, i) => (
          <div
            key={m.nombre}
            ref={(el) => { textosRef.current[i] = el; }}
            className="absolute top-1/2 opacity-0"
            style={{
              width: `min(${ajustesModulos[i].anchoTexto}vw, 520px)`,
              willChange: "transform, opacity",
              pointerEvents: editando ? "auto" : "none",
              // Mismo halo que los pasos del cómputo: el texto pasa sobre la
              // card y el fondo, y sin esto se pierde.
              textShadow: "0 2px 22px var(--bg), 0 2px 8px var(--bg), 0 0 40px var(--bg)",
            }}
          >
            {editando && (
              <Mango
                onArrastrar={arrancarArrastreTexto(i)}
                etiqueta="Mover texto"
                style={{ top: -30, left: 0 }}
              />
            )}
            <TextoT
              ruta={["modulos", String(i), "tag"]}
              className="mono font-bold uppercase tracking-[.18em]"
              style={{ color: "var(--accent)", fontSize: "calc(12px * var(--escala-txt, 1))" }}
            />
            <TextoEditable
              as="h2" className="mt-2 font-display"
              style={{ fontSize: "calc(clamp(30px, 3.8vw, 50px) * var(--escala-txt, 1))" }}
              valor={CLIPS_POR_MODULO[i]?.[activos[i]]?.titulo ?? m.nombre}
              onCambio={escribir(i, "titulo")}
            />
            <TextoEditable
              as="p" multilinea className="mt-4 leading-relaxed text-[var(--text)] opacity-90"
              style={{ fontSize: "calc(clamp(16px, 1.25vw, 19px) * var(--escala-txt, 1))" }}
              valor={CLIPS_POR_MODULO[i]?.[activos[i]]?.texto ?? m.texto}
              onCambio={escribir(i, "texto")}
            />
            <ul className="mt-5 space-y-1.5 text-[var(--text)] opacity-80"
              style={{ fontSize: "calc(15px * var(--escala-txt, 1))" }}>
              {(CLIPS_POR_MODULO[i]?.[activos[i]]?.bullets ?? m.bullets).map((b, n) => (
                <li key={b} className="flex gap-2">
                  <span style={{ color: m.c2 }}>—</span>
                  <TextoEditable
                    valor={b}
                    onCambio={(v) => {
                      const cl = CLIPS_POR_MODULO[i]?.[activos[i]];
                      const lista = [...(cl?.bullets ?? T.modulos[i].bullets)];
                      lista[n] = v;
                      if (cl) { cl.bullets = lista; guardarAjustes(); }
                      else { T.modulos[i].bullets = lista; guardarTextos(); }
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div ref={hojaRef}
             className="absolute left-1/2 top-1/2"
             style={{ transformStyle: "preserve-3d", willChange: "transform", width: `${ajustesModulos[0].ancho}vw`, aspectRatio: String(RELACION.desktop),
                      outline: editando ? "1px dashed rgba(120,160,255,.5)" : undefined }}>
          {editando && (
            <>
              <Mango
                onArrastrar={arrancarArrastre}
                etiqueta="Mover card"
                style={{ top: -30, left: 0 }}
              />
              <button
                onClick={() => setPanel(idxRef.current)}
                title="Abrir los ajustes de este módulo"
                className="absolute z-20 rounded-md px-1.5 py-1 text-[10px] font-bold text-white shadow-lg"
                style={{ top: -30, left: 96, background: "#4a5568", pointerEvents: "auto" }}
              >
                ⚙ Ajustes
              </button>
            </>
          )}
          {editando && ["nw", "ne", "sw", "se"].map((esq) => (
            <span
              key={esq}
              onPointerDown={arrancarResize}
              className="absolute z-10 h-3.5 w-3.5 rounded-sm border-2"
              style={{
                background: "#fff",
                borderColor: "var(--accent)",
                cursor: esq === "nw" || esq === "se" ? "nwse-resize" : "nesw-resize",
                [esq[0] === "n" ? "top" : "bottom"]: -7,
                [esq[1] === "w" ? "left" : "right"]: -7,
              }}
            />
          ))}
          <Cara m={MODULOS[caras[0]]} idx={caras[0]} activo={activos[caras[0]]}
                onCambiar={(i) => cambiarClip(caras[0], i)} />
          <Cara m={MODULOS[caras[1]]} idx={caras[1]} atras activo={activos[caras[1]]}
                onCambiar={(i) => cambiarClip(caras[1], i)} />
        </div>
      </div>

      {panel !== null && (
        <PanelFlotante
          titulo={`Módulo ${String(panel + 1).padStart(2, "0")} · ${T.modulos[panel]?.nombre ?? ""}`}
          onCerrar={() => setPanel(null)}
        >
          <Sliders
            campos={CAMPOS_MODULO}
            destino={ajustesModulos[panel] as unknown as Record<string, number>}
            onCambio={guardarAjustes}
          />
          <button
            onClick={() => {
              ajustesModulos.forEach((a, i) => { if (i !== panel) Object.assign(a, ajustesModulos[panel]); });
              guardarAjustes();
            }}
            className="mt-2 w-full rounded-md border border-white/10 py-1.5 text-[10px] text-[#8a97b0] hover:text-white"
          >
            Aplicar este encuadre a todos los módulos
          </button>
          <button
            onClick={() => { alinearColumnas(); guardarAjustes(); }}
            title="Empareja los módulos que quedaron corridos: por cada valor toma el que más se repite en su columna."
            className="mt-1.5 w-full rounded-md border border-white/10 py-1.5 text-[10px] text-[#8a97b0] hover:text-white"
          >
            ⇔ Alinear columnas
          </button>
          <button
            onClick={() => {
              if (confirm("¿Volver todo el encuadre a los valores originales? Los textos y los videos no se tocan.")) {
                reiniciarAjustes();
                guardarAjustes();
              }
            }}
            className="mt-1.5 w-full rounded-md border py-1.5 text-[10px]"
            style={{ borderColor: "rgba(255,95,95,.3)", color: "#ff9b9b" }}
          >
            ↺ Empezar el encuadre de cero
          </button>
        </PanelFlotante>
      )}

      {/* Riel: solo aporta altura de scroll. */}
      <div ref={railRef} className="relative">
        {MODULOS.map((m) => (
          <section key={m.nombre} style={{ height: `${ALTO_VH * 100}vh` }} />
        ))}
      </div>
    </>
  );
}
