"use client";

import { useEffect, useRef, useState } from "react";
import type { Clip } from "./videos";
import { rutaVideo, estiloCrop } from "./videos";

/**
 * Reproductor de una cara de la tarjeta. Reproduce el tramo [inicio, inicio+dur]
 * en loop; si hay más de un clip, al pasar el mouse aparece el control para
 * cambiar de video.
 */
export default function VideoCard({
  clips,
  color,
  etiqueta,
  activo,
  onCambiar,
}: {
  clips: Clip[];
  color: string;
  etiqueta?: string;
  /** Índice controlado desde afuera: el texto del módulo lo acompaña. */
  activo?: number;
  onCambiar?: (i: number) => void;
}) {
  const vidRef = useRef<HTMLVideoElement>(null);
  const [interno, setInterno] = useState(0);
  const [hover, setHover] = useState(false);

  const i = activo ?? interno;
  const setI = (n: number) => { setInterno(n); onCambiar?.(n); };
  const clip = clips[i];

  // Loop acotado al tramo elegido: se vuelve al inicio al pasarse del final.
  useEffect(() => {
    const v = vidRef.current;
    if (!v || !clip) return;
    const alCargar = () => { v.currentTime = clip.inicio; v.play().catch(() => {}); };
    const alAvanzar = () => {
      const fin = clip.duracion > 0 ? clip.inicio + clip.duracion : v.duration;
      if (v.currentTime >= fin || v.currentTime < clip.inicio - 0.1) {
        v.currentTime = clip.inicio;
      }
    };
    v.addEventListener("loadedmetadata", alCargar);
    v.addEventListener("timeupdate", alAvanzar);
    if (v.readyState >= 1) alCargar();
    return () => {
      v.removeEventListener("loadedmetadata", alCargar);
      v.removeEventListener("timeupdate", alAvanzar);
    };
  }, [clip]);

  if (!clip) return null;
  const varios = clips.length > 1;

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={{ pointerEvents: "auto" }}
    >
      <video
        ref={vidRef}
        key={clip.src}
        style={estiloCrop(clip)}
        src={rutaVideo(clip.src)}
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
      />

      {etiqueta && (
        <span
          className="pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.14em] backdrop-blur-sm"
          style={{ background: "rgba(7,11,22,.72)", color }}
        >
          {etiqueta}
        </span>
      )}

      {varios && (
        <>
          {/* Velo + control, revelados al pasar el mouse. */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 transition-opacity duration-300"
            style={{
              background: "linear-gradient(to top, rgba(7,11,22,.92), transparent)",
              opacity: hover ? 1 : 0,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4 pb-4 transition-all duration-300"
            style={{
              opacity: hover ? 1 : 0,
              transform: `translateY(${hover ? 0 : 14}px)`,
              pointerEvents: hover ? "auto" : "none",
            }}
          >
            <div className="flex gap-1.5">
              {clips.map((_, n) => (
                <button
                  key={n}
                  onClick={() => setI(n)}
                  aria-label={`Video ${n + 1}`}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: n === i ? 22 : 8,
                    background: n === i ? color : "rgba(255,255,255,.35)",
                  }}
                />
              ))}
            </div>
            <button
              onClick={() => setI((i + 1) % clips.length)}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-transform hover:scale-105"
              style={{ background: color, color: "#06122e" }}
            >
              Ver más
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
