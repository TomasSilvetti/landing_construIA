"use client";

import { useEffect, useRef } from "react";
import { clamp, lerp, scrollState, smoothstep, RUBROS } from "./scrollState";
import { T } from "./textos";
import { TextoT } from "./TextoEditable";

/* Los pasos del relato. Cada uno ocupa un tramo igual del riel. */
const PASOS = T.pasos;

/** Elementos reales del modelo, por rubro. */
const CUENTA: Record<string, number> = {
  muro: 104, losa: 12, cubierta: 5, viga: 83, columna: 28,
  abertura: 11, escalera: 11, baranda: 253, revest: 7, instal: 38,
};
const ORDEN = Object.keys(CUENTA);

/** Cara de atrás de la tarjeta: el cómputo ya convertido a lista de compra. */
const MATERIALES = [
  { c: "#8a94a8", nom: "Cemento",          det: "Bolsa 50 kg",      cant: "1.840", u: "bolsas" },
  { c: "#d98f4a", nom: "Hierro del 8",     det: "Barra 12 m",       cant: "612",   u: "barras" },
  { c: "#c2703f", nom: "Ladrillo hueco",   det: "18×18×33",         cant: "24.600", u: "u" },
  { c: "#cbb994", nom: "Arena",            det: "A granel",         cant: "186",   u: "m³" },
  { c: "#9aa3b2", nom: "Piedra partida",   det: "6–20 mm",          cant: "142",   u: "m³" },
  { c: "#7ee3c6", nom: "Cal hidratada",    det: "Bolsa 25 kg",      cant: "940",   u: "bolsas" },
  { c: "#5b8cff", nom: "Membrana",         det: "Rollo 10 m²",      cant: "38",    u: "rollos" },
  { c: "#ff9ecd", nom: "Aberturas",        det: "Aluminio línea A30", cant: "11",  u: "u" },
];

const ALTO_VH = 1.3;

/* Tema: la landing arranca clara y vira a oscuro con la detección. */
const CLARO = { bg:"#eef1f7", text:"#10182b", muted:"#5a6782", accent:"#2b5bd7" };
const OSCURO = { bg:"#070b16", text:"#e9edf6", muted:"#8a97b0", accent:"#5b8cff" };
const hex2rgb = (h: string) => [
  parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16),
];
const mezclar = (a: string, b: string, t: number) => {
  const A = hex2rgb(a), B = hex2rgb(b);
  return `rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],t))).join(",")})`;
};

export default function SecuenciaComputo() {
  const rielRef = useRef<HTMLDivElement>(null);
  const pasosRef = useRef<(HTMLDivElement | null)[]>([]);
  const listaRef = useRef<HTMLDivElement>(null);
  const giroRef = useRef<HTMLDivElement>(null);
  const filasRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const raiz = document.querySelector(".landing-root") as HTMLElement | null;
    let raf = 0;

    const aplicarTema = (k: number) => {
      const bg = mezclar(CLARO.bg, OSCURO.bg, k);
      const destino = raiz ?? document.documentElement;
      destino.style.setProperty("--bg", bg);
      destino.style.setProperty("--text", mezclar(CLARO.text, OSCURO.text, k));
      destino.style.setProperty("--muted", mezclar(CLARO.muted, OSCURO.muted, k));
      destino.style.setProperty("--accent", mezclar(CLARO.accent, OSCURO.accent, k));
      destino.style.setProperty("--border", k < 0.5 ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.08)");
      // El navbar lee esto para pasar de vidrio oscuro a vidrio claro.
      destino.style.setProperty("--nav-k", String(1 - k));
      // html/body tienen el fondo fijado en globals.css: hay que pisarlo.
      document.documentElement.style.background = bg;
      document.body.style.background = bg;
    };

    // La sección de la solución vuelve al mundo claro y se lleva el 3D con ella.
    const solucion = document.querySelector("[data-solucion]") as HTMLElement | null;
    const problema = document.querySelector("[data-problema]") as HTMLElement | null;

    /** Cuánto ocupa el centro del viewport una sección: 1 = centrada. */
    const presencia = (el: HTMLElement | null, desde: number, hasta: number) => {
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      return 1 - smoothstep(d, desde, hasta);
    };

    const loop = () => {
      const riel = rielRef.current;
      if (!riel) { raf = requestAnimationFrame(loop); return; }

      const vh = window.innerHeight;
      const alto = vh * ALTO_VH;
      const total = alto * PASOS.length;
      const y = window.scrollY + vh * 0.5 - riel.offsetTop;
      const p = clamp(y / total);

      scrollState.computo = p;

      // El fondo se abre a claro en cuanto el bloque del dolor empieza a salir
      // (ProblemaFijo escribe `salidaProblema`), y sigue claro en la solución.
      const claro = Math.max(presencia(solucion, 0.25, 1.05), scrollState.salidaProblema);
      scrollState.ocultarSolucion = claro;

      // El tema se calcula siempre: fuera del riel quedaría trabado.
      aplicarTema(smoothstep(p, 0.16, 0.40) * (1 - claro));

      const dentro = y > -vh && y < total + vh;
      // Los rótulos no entran hasta que el hero terminó de irse: si no, el
      // "Paso 1" y el título del hero se pisan en la misma pantalla.
      const entrada = smoothstep(y, -vh * 0.45, 0);

      // Rótulos: el que se va sube, el que viene entra desde abajo.
      const n = PASOS.length;
      const u = clamp(p * n, 0, n - 0.001);
      const idx = Math.floor(u);
      const t = smoothstep(u - idx, 0.72, 1);
      for (let j = 0; j < n; j++) {
        const el = pasosRef.current[j];
        if (!el) continue;
        let dy = 0, op = 0;
        if (dentro) {
          if (j === idx) { dy = -vh * 0.16 * t; op = (1 - t) * entrada; }
          else if (j === idx + 1) { dy = vh * 0.16 * (1 - t); op = t * entrada; }
        }
        el.style.opacity = String(op);
        el.style.transform = `translateY(calc(-50% + ${dy}px))`;
        el.style.visibility = op < 0.01 ? "hidden" : "visible";
      }

      // Listado: entra fila por fila durante el paso 3, GIRA a la cara de
      // materiales exactamente cuando el rótulo cambia al paso 4, y se va.
      // El rango del giro replica el del cruce de rótulos: (2+0.72)/4 → 3/4.
      const lista = dentro ? smoothstep(p, 0.54, 0.66) : 0;
      const giro = dentro ? smoothstep(p, 0.68, 0.75) : 0;
      const salida = smoothstep(p, 0.95, 1);
      if (listaRef.current) {
        const op = lista * (1 - salida);
        listaRef.current.style.opacity = String(op);
        listaRef.current.style.transform =
          `translateX(${salida * (window.innerWidth * 0.36 + 40)}px)`;
        listaRef.current.style.visibility = op < 0.01 ? "hidden" : "visible";
      }
      // El giro va en su propia capa: mezclarlo con la opacidad aplana el 3D.
      if (giroRef.current) {
        giroRef.current.style.transform = `rotateY(${giro * 180}deg)`;
      }
      // Las filas entran escalonadas solo en la cara que se está viendo.
      filasRef.current.forEach((f, i) => {
        if (!f) return;
        const a = (i / ORDEN.length) * 0.75;
        const k = smoothstep(lista, a, a + 0.28);
        f.style.opacity = String(k);
        f.style.transform = `translateX(${(1 - k) * 14}px)`;
      });

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      {/* Rótulos de paso: fijos, sincronizados con el modelo. */}
      <div className="pointer-events-none fixed inset-0 z-20" aria-hidden={false}>
        {PASOS.map((s, i) => (
          <div
            key={s.tag}
            ref={(el) => { pasosRef.current[i] = el; }}
            className="absolute left-[5vw] top-1/2 w-[min(34vw,470px)] opacity-0"
            style={{
              willChange: "transform, opacity",
              // El texto pasa por encima del modelo: sin este halo se pierde
              // sobre las zonas claras de la casa.
              textShadow: "0 2px 22px var(--bg), 0 2px 8px var(--bg), 0 0 40px var(--bg)",
            }}
          >
            <TextoT ruta={["pasos", String(i), "tag"]}
              className="mono text-xs font-bold uppercase tracking-[.18em]"
              style={{ color: "var(--accent)" }} />
            <TextoT as="h2" ruta={["pasos", String(i), "h"]} className="mt-2 font-display text-[clamp(30px,3.8vw,50px)]" />
            <TextoT as="p" multilinea ruta={["pasos", String(i), "p"]}
              className="mt-4 text-[clamp(16px,1.25vw,19px)] leading-relaxed text-[var(--text)] opacity-90" />
          </div>
        ))}
      </div>

      {/* Tarjeta de cómputo: gira sobre su eje y del otro lado están los
          materiales. Envoltorio aparte porque `perspective` no puede vivir en
          el mismo elemento que rota. */}
      <div
        className="pointer-events-none fixed right-[4vw] top-[54%] z-20 w-[min(27vw,360px)] -translate-y-1/2"
        style={{ perspective: 1400 }}
      >
        {/* Capa de opacidad SEPARADA de la que rota: un opacity != 1 fuerza
            transform-style: flat y anula el preserve-3d, con lo que se ve la
            cara de adelante espejada en vez de la de atrás. */}
        <div ref={listaRef} className="opacity-0" style={{ willChange: "opacity, transform" }}>
        <div
          ref={giroRef}
          className="relative"
          style={{ transformStyle: "preserve-3d", willChange: "transform" }}
        >
          {/* Cara A — cantidades por rubro */}
          <div
            className="rounded-2xl border border-[var(--border)] px-4 py-3.5 backdrop-blur-md"
            style={{ background: "rgba(9,14,26,.92)", backfaceVisibility: "hidden" }}
          >
            <TextoT as="h3" ruta={["computo","tituloA"]} className="text-[14px] font-semibold text-white" />
            <TextoT as="p" ruta={["computo","subA"]} className="mono mb-2 text-[10px] text-[#8a97b0]" />
            {ORDEN.map((r, i) => (
              <div
                key={r}
                ref={(el) => { filasRef.current[i] = el; }}
                className="flex items-center gap-2 border-t border-white/10 py-[5px] opacity-0 first-of-type:border-t-0"
              >
                <span className="h-2 w-2 flex-none rounded-[2px]" style={{ background: RUBROS[r].c }} />
                <span className="flex-1 text-[12px] leading-tight text-white">
                  {RUBROS[r].lab}
                  <small className="block text-[9.5px] text-[#8a97b0]">{CUENTA[r]} elementos</small>
                </span>
                <span className="text-right text-[12px] leading-tight tabular-nums text-white">
                  {RUBROS[r].cant}
                  <small className="block text-[9.5px] text-[#8a97b0]">{RUBROS[r].u}</small>
                </span>
              </div>
            ))}
          </div>

          {/* Cara B — materiales a comprar */}
          <div
            className="absolute inset-0 rounded-2xl border px-4 py-3.5 backdrop-blur-md"
            style={{
              background: "rgba(9,14,26,.92)",
              borderColor: "rgba(126,227,198,.28)",
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <TextoT as="h3" ruta={["computo","tituloB"]} className="text-[14px] font-semibold text-white" />
            <TextoT as="p" ruta={["computo","subB"]} className="mono mb-2 text-[10px] text-[#8a97b0]" />
            {MATERIALES.map((m) => (
              <div
                key={m.nom}
                className="flex items-center gap-2 border-t border-white/10 py-[5px] first-of-type:border-t-0"
              >
                <span className="h-2 w-2 flex-none rounded-[2px]" style={{ background: m.c }} />
                <span className="flex-1 text-[12px] leading-tight text-white">
                  {m.nom}
                  <small className="block text-[9.5px] text-[#8a97b0]">{m.det}</small>
                </span>
                <span className="text-right text-[12px] leading-tight tabular-nums text-white">
                  {m.cant}
                  <small className="block text-[9.5px] text-[#8a97b0]">{m.u}</small>
                </span>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>

      {/* Riel: solo aporta altura de scroll. */}
      <div ref={rielRef} className="relative">
        {PASOS.map((s) => (
          <section key={s.tag} style={{ height: `${ALTO_VH * 100}vh` }} />
        ))}
      </div>
    </>
  );
}
