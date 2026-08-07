"use client";

import { useEffect, useRef, useState } from "react";
import type { Clip } from "./videos";
import { rutaVideo, estiloCrop, esMobil, RELACION } from "./videos";
import Encuadrador from "./Encuadrador";

/**
 * Línea de tiempo con miniaturas del video y dos manijas arrastrables para
 * marcar el tramo que entra en loop. Las miniaturas se extraen en el navegador
 * buscando N posiciones del clip y volcándolas a un canvas.
 */
const CUADROS = 12;

export default function Recortador({ clip, onCambio }: { clip: Clip; onCambio: () => void }) {
  const [dur, setDur] = useState(0);
  const [tiras, setTiras] = useState<string[]>([]);
  const [arrastre, setArrastre] = useState<"ini" | "fin" | null>(null);
  const barraRef = useRef<HTMLDivElement>(null);
  const previaRef = useRef<HTMLVideoElement>(null);

  /* --- Miniaturas ---------------------------------------------------- */
  useEffect(() => {
    let cancelado = false;
    setTiras([]);
    const v = document.createElement("video");
    v.src = rutaVideo(clip.src);
    v.muted = true;
    v.crossOrigin = "anonymous";
    const lienzo = document.createElement("canvas");
    const ctx = lienzo.getContext("2d");
    const salida: string[] = [];
    let n = 0;

    const buscar = () => {
      if (cancelado || n >= CUADROS) { if (!cancelado) setTiras([...salida]); return; }
      v.currentTime = (v.duration * (n + 0.5)) / CUADROS;
    };
    v.onloadedmetadata = () => {
      if (cancelado) return;
      setDur(v.duration);
      lienzo.width = 96;
      lienzo.height = Math.round((96 * v.videoHeight) / v.videoWidth) || 54;
      buscar();
    };
    v.onseeked = () => {
      if (cancelado || !ctx) return;
      ctx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
      salida.push(lienzo.toDataURL("image/jpeg", 0.55));
      n++;
      // Repintado progresivo: la tira aparece de a poco en vez de golpe.
      setTiras([...salida]);
      buscar();
    };

    return () => { cancelado = true; v.src = ""; };
  }, [clip.src]);

  /* --- Arrastre de las manijas --------------------------------------- */
  useEffect(() => {
    if (!arrastre || !dur) return;
    const mover = (e: PointerEvent) => {
      const b = barraRef.current;
      if (!b) return;
      const r = b.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur;
      if (arrastre === "ini") {
        const fin = clip.duracion > 0 ? clip.inicio + clip.duracion : dur;
        clip.inicio = Math.min(t, fin - 0.5);
        if (clip.duracion > 0) clip.duracion = fin - clip.inicio;
        if (previaRef.current) previaRef.current.currentTime = clip.inicio;
      } else {
        clip.duracion = Math.max(0.5, t - clip.inicio);
      }
      clip.inicio = Math.round(clip.inicio * 10) / 10;
      clip.duracion = Math.round(clip.duracion * 10) / 10;
      onCambio();
    };
    const soltar = () => setArrastre(null);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
  }, [arrastre, dur, clip, onCambio]);


  const finReal = clip.duracion > 0 ? clip.inicio + clip.duracion : dur;
  const pctIni = dur ? (clip.inicio / dur) * 100 : 0;
  const pctFin = dur ? (finReal / dur) * 100 : 100;

  return (
    <div>
      {/* Qué parte del video entra en la card */}
      <Encuadrador clip={clip} onCambio={onCambio} />

      {/* Previa: el marco real de la card, con el recorte ya aplicado. */}
      <p className="mb-1 mt-2 text-[10px] uppercase tracking-wider text-[#8a97b0]">
        Así se va a ver
      </p>
      <div
        className="relative mx-auto mb-2 overflow-hidden rounded-md bg-black"
        style={{
          aspectRatio: String(esMobil(clip) ? RELACION.mobil : RELACION.desktop),
          width: esMobil(clip) ? "42%" : "100%",
        }}
      >
        <video
          ref={previaRef}
          key={clip.src}
          src={rutaVideo(clip.src)}
          style={estiloCrop(clip)}
          muted playsInline autoPlay loop draggable={false}
          onLoadedMetadata={(e) => { setDur(e.currentTarget.duration); e.currentTarget.currentTime = clip.inicio; }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            const fin = clip.duracion > 0 ? clip.inicio + clip.duracion : v.duration;
            if (v.currentTime >= fin || v.currentTime < clip.inicio - 0.1) v.currentTime = clip.inicio;
          }}
        />
      </div>

      {/* Tira de miniaturas + manijas */}
      <div
        ref={barraRef}
        className="relative mb-1 h-12 select-none overflow-hidden rounded-md bg-black/50"
      >
        <div className="flex h-full">
          {tiras.length
            ? tiras.map((t, i) => (
                <img key={i} src={t} alt="" draggable={false}
                     className="h-full flex-1 object-cover opacity-90" style={{ minWidth: 0 }} />
              ))
            : <div className="grid w-full place-content-center text-[10px] text-[#8a97b0]">
                extrayendo cuadros…
              </div>}
        </div>

        {/* Zonas descartadas */}
        <div className="pointer-events-none absolute inset-y-0 left-0 bg-black/70"
             style={{ width: `${pctIni}%` }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 bg-black/70"
             style={{ width: `${100 - pctFin}%` }} />

        {/* Manijas */}
        {(["ini", "fin"] as const).map((cual) => (
          <div
            key={cual}
            onPointerDown={() => setArrastre(cual)}
            className="absolute inset-y-0 w-3 cursor-ew-resize"
            style={{
              left: `calc(${cual === "ini" ? pctIni : pctFin}% - 6px)`,
              background: arrastre === cual ? "#ffd166" : "var(--accent)",
              borderRadius: 3,
              boxShadow: "0 0 0 1px rgba(0,0,0,.5)",
            }}
          >
            <span className="absolute left-1/2 top-1/2 h-4 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded bg-black/45" />
          </div>
        ))}
      </div>

      <div className="flex justify-between text-[10px] text-[#8a97b0]">
        <span className="tabular-nums">inicio {clip.inicio.toFixed(1)}s</span>
        <span className="tabular-nums text-white">
          loop de {(finReal - clip.inicio).toFixed(1)}s
        </span>
        <span className="tabular-nums">fin {finReal.toFixed(1)}s</span>
      </div>
      <button
        onClick={() => { clip.inicio = 0; clip.duracion = 0; onCambio(); }}
        className="mt-1.5 w-full rounded-md border border-white/10 py-1 text-[10px] text-[#8a97b0] hover:text-white"
      >
        Usar el video completo
      </button>
    </div>
  );
}
