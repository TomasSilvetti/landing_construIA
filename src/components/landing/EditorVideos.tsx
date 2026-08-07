"use client";

import { useEffect, useState } from "react";
import { useEdicion } from "./edicion";
import { BIBLIOTECA, CLIPS_POR_MODULO, CLIP_CTA, ajustesModulos, ajustesCta, esMobil, type Clip } from "./videos";
import Recortador from "./Recortador";
import { T } from "./textos";
import { CAMPOS_MODULO, CAMPOS_CTA, Sliders } from "./camposEdicion";

/**
 * Asigna clips a cada módulo (arrastrando desde la biblioteca) y recorta el
 * tramo que entra en loop. Guarda en localStorage; "Fijar" copia el bloque
 * listo para pegar en videos.ts.
 *
 * Temporal: al cerrar la edición se borra este componente y su montaje.
 */
/**
 * Campo de viñetas. Mantiene el texto crudo en estado propio: si se derivara de
 * `clip.bullets` en cada tecla, el filtro de líneas vacías se comería el Enter
 * antes de que se pudiera escribir la viñeta siguiente.
 */
function CampoBullets({
  clip, guardar, placeholder,
}: { clip: Clip; guardar: () => void; placeholder: string }) {
  const [txt, setTxt] = useState((clip.bullets ?? []).join("\n"));
  return (
    <textarea
      value={txt}
      rows={3}
      placeholder={placeholder}
      onChange={(e) => {
        setTxt(e.target.value);
        const lineas = e.target.value.split("\n").map((l) => l.trim()).filter(Boolean);
        clip.bullets = lineas.length ? lineas : undefined;
        guardar();
      }}
      className="w-full resize-y rounded-md border border-white/10 bg-black/40 p-2 text-[11.5px] leading-snug text-white outline-none focus:border-[var(--accent)]"
    />
  );
}

export default function EditorVideos() {
  const visible = useEdicion();
  const [abierto, setAbierto] = useState(false);
  const [mod, setMod] = useState(0);          // −1 = CTA final
  const [sel, setSel] = useState(0);          // clip seleccionado dentro del módulo
  const [copiado, setCopiado] = useState(false);
  const [, redibujar] = useState(0);



  const lista: Clip[] = mod === -1 ? [CLIP_CTA] : CLIPS_POR_MODULO[mod] ?? [];
  const clip = lista[Math.min(sel, lista.length - 1)];

  const guardar = () => {
    try {
      localStorage.setItem("videosLanding",
        JSON.stringify({ modulos: CLIPS_POR_MODULO, cta: CLIP_CTA,
                         ajustes: ajustesModulos, cta2: ajustesCta }));
    } catch { /* localStorage bloqueado */ }
    redibujar((n) => n + 1);
    window.dispatchEvent(new Event("videos-cambiaron"));
  };

  const fijar = () => {
    const esc = (v: string) => JSON.stringify(v);
    const fmt = (c: Clip) => {
      // Con texto propio no alcanza el helper c(): va el objeto completo.
      if (c.titulo || c.texto || c.bullets?.length || c.formato || c.crop) {
        const extra = [
          c.titulo ? `titulo: ${esc(c.titulo)}` : "",
          c.texto ? `texto: ${esc(c.texto)}` : "",
          c.bullets?.length ? `bullets: [${c.bullets.map(esc).join(", ")}]` : "",
          c.formato ? `formato: "${c.formato}"` : "",
          c.crop ? `crop: { x: ${c.crop.x}, y: ${c.crop.y}, w: ${c.crop.w}, h: ${c.crop.h} }` : "",
        ].filter(Boolean).join(", ");
        return `{ src: "${c.src}", inicio: ${c.inicio}, duracion: ${c.duracion}, ${extra} }`;
      }
      return c.inicio || c.duracion ? `c("${c.src}", ${c.inicio}, ${c.duracion})` : `c("${c.src}")`;
    };
    const txt =
`export const ajustesModulos: AjusteModulo[] = ${JSON.stringify(ajustesModulos, null, 2)};

export const ajustesCta = ${JSON.stringify(ajustesCta, null, 2)};

export const CLIPS_POR_MODULO: Clip[][] = [
${CLIPS_POR_MODULO.map((l, i) =>
  `  /* ${String(i + 1).padStart(2, "0")} ${T.modulos[i]?.nombre ?? ""} */\n  [${l.map(fmt).join(", ")}],`
).join("\n")}
];

export const CLIP_CTA: Clip = ${fmt(CLIP_CTA)};`;
    navigator.clipboard.writeText(txt);
    console.log("=== Pegar en videos.ts ===\n" + txt);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  };


  if (!visible) return null;

  if (!abierto) {
    return (
      <button
        onClick={() => setAbierto(true)}
        className="fixed bottom-3 left-[9.5rem] z-[70] rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-white backdrop-blur-md"
        style={{ background: "rgba(10,15,28,.94)" }}
      >
        🎬 Videos
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-3 left-3 z-[70] flex max-h-[86vh] w-[420px] flex-col rounded-xl border border-[var(--border)] text-xs backdrop-blur-md"
      style={{ background: "rgba(10,15,28,.97)" }}
    >
      <div className="flex items-center justify-between border-b border-white/10 p-3">
        <span className="font-bold text-white">Videos por módulo</span>
        <button onClick={() => setAbierto(false)} className="px-1 text-[#8a97b0] hover:text-white">✕</button>
      </div>

      {/* Selector de módulo */}
      <div className="flex flex-wrap gap-1 border-b border-white/10 p-2">
        {T.modulos.map((m, i) => (
          <button
            key={m.nombre}
            onClick={() => { setMod(i); setSel(0); }}
            className="rounded-md px-2 py-1 text-[10px]"
            style={{
              background: mod === i ? "var(--accent)" : "rgba(255,255,255,.06)",
              color: mod === i ? "#fff" : "#8a97b0",
            }}
          >
            {String(i + 1).padStart(2, "0")}
          </button>
        ))}
        <button
          onClick={() => { setMod(-1); setSel(0); }}
          className="rounded-md px-2 py-1 text-[10px]"
          style={{
            background: mod === -1 ? "#ffd166" : "rgba(255,255,255,.06)",
            color: mod === -1 ? "#06122e" : "#8a97b0",
          }}
        >
          CTA
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <p className="mb-2 text-[11px] text-white">
          {mod === -1 ? "CTA final" : T.modulos[mod]?.nombre}
        </p>

        {/* Clips asignados: se reordenan y se borran acá */}
        <div className="mb-3 min-h-[48px] rounded-lg border border-white/10 p-2">
          {lista.length === 0 && (
            <p className="py-3 text-center text-[10.5px] text-[#8a97b0]">
{mod === -1 ? "Doble clic en la biblioteca para elegir el video del CTA" : "Doble clic sobre un video de la biblioteca"}
            </p>
          )}
          {lista.map((cl, i) => (
            <div
              key={`${cl.src}-${i}`}
              onClick={() => setSel(i)}
              className="mb-1 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5"
              style={{ background: i === sel ? "rgba(91,140,255,.22)" : "rgba(255,255,255,.05)" }}
            >
              <span className="text-[10px] text-[#8a97b0]">{i + 1}</span>
              <span className="flex-1 truncate text-[11px] text-white">{cl.src}</span>
              <span className="mono text-[9.5px] text-[#8a97b0]">
                {cl.inicio}s{cl.duracion ? ` +${cl.duracion}s` : ""}
              </span>
              {mod !== -1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); lista.splice(i, 1); setSel(0); guardar(); }}
                  className="text-[#ff8a8a] hover:text-white"
                >✕</button>
              )}
            </div>
          ))}
        </div>

        {clip && (
          <div className="mb-3 rounded-lg bg-white/5 p-2">
            <Recortador clip={clip} onCambio={guardar} />

            {/* Forma de la card para este clip. */}
            <div className="mt-3 flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-[#8a97b0]">Formato</span>
              {(["desktop", "mobil"] as const).map((f) => {
                const act = esMobil(clip) === (f === "mobil");
                return (
                  <button
                    key={f}
                    onClick={() => { clip.formato = f; guardar(); }}
                    className="rounded-md px-2 py-1 text-[10px]"
                    style={{
                      background: act ? "var(--accent)" : "rgba(255,255,255,.06)",
                      color: act ? "#fff" : "#8a97b0",
                    }}
                  >
                    {f === "mobil" ? "📱 Teléfono" : "🖥 Apaisado"}
                  </button>
                );
              })}
              <button
                onClick={() => { clip.formato = undefined; guardar(); }}
                className="ml-auto text-[10px] text-[#8a97b0] hover:text-white"
                title="Volver a deducirlo del archivo"
              >auto</button>
            </div>

            {/* Texto propio del clip: el de al lado cambia con el video. */}
            <p className="mb-1 mt-3 text-[10px] uppercase tracking-wider text-[#8a97b0]">
              Texto de este video <span className="normal-case">(vacío = el del módulo)</span>
            </p>
            <input
              value={clip.titulo ?? ""}
              placeholder={mod === -1 ? "" : T.modulos[mod]?.nombre}
              onChange={(e) => { clip.titulo = e.target.value || undefined; guardar(); }}
              className="mb-1.5 w-full rounded-md border border-white/10 bg-black/40 px-2 py-1.5 text-[11.5px] text-white outline-none focus:border-[var(--accent)]"
            />
            <textarea
              value={clip.texto ?? ""}
              rows={2}
              placeholder={mod === -1 ? "" : T.modulos[mod]?.texto}
              onChange={(e) => { clip.texto = e.target.value || undefined; guardar(); }}
              className="mb-1.5 w-full resize-y rounded-md border border-white/10 bg-black/40 p-2 text-[11.5px] leading-snug text-white outline-none focus:border-[var(--accent)]"
            />
            {/* Viñetas: una por línea. `key` fuerza el remontaje al cambiar de
                clip, para que el borrador arranque con los valores correctos. */}
            <CampoBullets
              key={`${clip.src}-${sel}`}
              clip={clip}
              guardar={guardar}
              placeholder={mod === -1 ? "" : (T.modulos[mod]?.bullets ?? []).join("\n")}
            />
            <p className="mt-1 text-[9.5px] text-[#8a97b0]">Una viñeta por línea</p>
          </div>
        )}

        {/* Biblioteca */}
        <p className="mb-1.5 text-[10px] uppercase tracking-wider text-[#8a97b0]">
          Biblioteca <span className="normal-case tracking-normal">· doble clic para agregar</span>
        </p>
        <div className="grid grid-cols-2 gap-1">
          {BIBLIOTECA.map((b) => (
            <button
              key={b.src}
              onDoubleClick={() => {
                if (mod === -1) {
                  // El CTA tiene UN video: se reemplaza, no se agrega. `lista`
                  // es un array temporal, así que un push acá se perdería.
                  Object.assign(CLIP_CTA, { src: b.src, inicio: 0, duracion: 0, crop: undefined });
                } else {
                  lista.push({ src: b.src, inicio: 0, duracion: 0 });
                  setSel(lista.length - 1);
                }
                guardar();
              }}
              className="truncate rounded-md bg-white/5 px-2 py-1.5 text-left text-[10px] text-[#c7d0e0] transition-colors hover:bg-[var(--accent)]/25 hover:text-white"
              title={mod === -1 ? `${b.nombre} — doble clic para usarlo en el CTA` : `${b.nombre} — doble clic para agregarlo`}
            >
              {b.nombre}
            </button>
          ))}
        </div>

        {/* Encuadre: los del módulo elegido, o los del CTA */}
        <p className="mb-1.5 mt-4 text-[10px] uppercase tracking-wider text-[#8a97b0]">
          {mod === -1 ? "Encuadre del CTA final" : `Encuadre del módulo ${String(mod + 1).padStart(2, "0")}`}
        </p>
        <div className="rounded-lg bg-white/5 p-2">
          <Sliders
            campos={mod === -1 ? CAMPOS_CTA : CAMPOS_MODULO}
            destino={(mod === -1 ? ajustesCta : ajustesModulos[mod]) as unknown as Record<string, number>}
            onCambio={guardar}
          />
          <button
            onClick={() => {
              if (mod === -1) return;
              ajustesModulos.forEach((a, i) => { if (i !== mod) Object.assign(a, ajustesModulos[mod]); });
              guardar();
            }}
            className="mt-1 w-full rounded-md border border-white/10 py-1 text-[10px] text-[#8a97b0] hover:text-white"
            style={{ display: mod === -1 ? "none" : undefined }}
          >
            Aplicar este encuadre a todos los módulos
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-t border-white/10 p-2">
        <button
          onClick={() => { try { localStorage.removeItem("videosLanding"); } catch { /* bloqueado */ } location.reload(); }}
          className="rounded-lg border border-white/10 px-3 py-2 text-[#8a97b0] hover:text-white"
        >↺</button>
        <button
          onClick={fijar}
          className="flex-1 rounded-lg py-2 font-semibold text-[#06122e]"
          style={{ background: copiado ? "#7ee3c6" : "#ffd166" }}
        >
          {copiado ? "✓ Copiado — pegalo en videos.ts" : "📌 Fijar y copiar"}
        </button>
      </div>
    </div>
  );
}
