"use client";

import { useEffect, useRef, useState } from "react";
import type { Clip } from "./videos";
import { rutaVideo, esMobil, RELACION } from "./videos";

/**
 * Elige qué parte del video entra en la card. Sobre el video completo se dibuja
 * un rectángulo con manijas en bordes y esquinas; lo de afuera queda oscurecido.
 *
 * El rectángulo mantiene SIEMPRE la proporción de la card: si no, el video se
 * vería estirado al mapearlo al marco.
 */
type Zona = "mover" | "n" | "s" | "e" | "o" | "ne" | "no" | "se" | "so";

export default function Encuadrador({ clip, onCambio }: { clip: Clip; onCambio: () => void }) {
  const cajaRef = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState({ w: 16, h: 9 });
  const [gesto, setGesto] = useState<Zona | null>(null);

  const relCard = esMobil(clip) ? RELACION.mobil : RELACION.desktop;
  /** Alto del recorte, en fracción, para un ancho dado y sin deformar. */
  const altoDe = (w: number) => (w * (dim.w / dim.h)) / relCard;

  // Recorte por defecto: el mayor rectángulo con la proporción de la card.
  const rect = clip.crop ?? (() => {
    let w = 1, h = altoDe(1);
    if (h > 1) { h = 1; w = (relCard * h * dim.h) / dim.w; }
    return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
  })();

  useEffect(() => {
    if (!gesto) return;
    const mover = (e: PointerEvent) => {
      const c = cajaRef.current;
      if (!c) return;
      const b = c.getBoundingClientRect();
      const dx = e.movementX / b.width;
      const dy = e.movementY / b.height;
      const r = { ...rect };

      if (gesto === "mover") {
        r.x += dx;
        r.y += dy;
      } else {
        // Cualquier manija redimensiona conservando la proporción: se toma el
        // ancho nuevo y el alto sale de ahí.
        let w = r.w;
        if (gesto.includes("e")) w = r.w + dx;
        else if (gesto.includes("o")) w = r.w - dx;
        else if (gesto === "s") w = (r.h + dy) * relCard * dim.h / dim.w;
        else if (gesto === "n") w = (r.h - dy) * relCard * dim.h / dim.w;

        w = Math.max(0.08, Math.min(1, w));
        let h = altoDe(w);
        if (h > 1) { h = 1; w = (relCard * h * dim.h) / dim.w; }

        // Anclar el lado opuesto al que se arrastra.
        if (gesto.includes("o")) r.x = r.x + r.w - w;
        if (gesto.includes("n")) r.y = r.y + r.h - h;
        if (gesto === "n" || gesto === "s") r.x = r.x + (r.w - w) / 2;
        if (gesto === "e" || gesto === "o") r.y = r.y + (r.h - h) / 2;
        r.w = w;
        r.h = h;
      }

      // Nunca salirse del video.
      r.x = Math.max(0, Math.min(1 - r.w, r.x));
      r.y = Math.max(0, Math.min(1 - r.h, r.y));
      const red = (v: number) => Math.round(v * 1000) / 1000;
      clip.crop = { x: red(r.x), y: red(r.y), w: red(r.w), h: red(r.h) };
      onCambio();
    };
    const soltar = () => setGesto(null);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
  }, [gesto, rect, clip, onCambio, relCard, dim]);

  const pct = (v: number) => `${v * 100}%`;
  const MANIJAS: { z: Zona; est: React.CSSProperties; cur: string }[] = [
    { z: "no", est: { left: 0, top: 0 }, cur: "nwse-resize" },
    { z: "ne", est: { right: 0, top: 0 }, cur: "nesw-resize" },
    { z: "so", est: { left: 0, bottom: 0 }, cur: "nesw-resize" },
    { z: "se", est: { right: 0, bottom: 0 }, cur: "nwse-resize" },
  ];

  return (
    <div>
      <div
        ref={cajaRef}
        className="relative mb-1 w-full select-none overflow-hidden rounded-md bg-black"
        style={{ aspectRatio: String(dim.w / dim.h) }}
      >
        <video
          key={clip.src}
          src={rutaVideo(clip.src)}
          className="h-full w-full object-contain"
          muted playsInline autoPlay loop draggable={false}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            setDim({ w: v.videoWidth || 16, h: v.videoHeight || 9 });
            v.currentTime = clip.inicio;
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            const fin = clip.duracion > 0 ? clip.inicio + clip.duracion : v.duration;
            if (v.currentTime >= fin || v.currentTime < clip.inicio - 0.1) v.currentTime = clip.inicio;
          }}
        />

        {/* Lo que queda afuera del recorte */}
        <div className="pointer-events-none absolute inset-0"
             style={{ boxShadow: "0 0 0 9999px rgba(0,0,0,.62)", clipPath: "inset(0)" }} />
        <div
          className="absolute"
          style={{
            left: pct(rect.x), top: pct(rect.y), width: pct(rect.w), height: pct(rect.h),
            boxShadow: "0 0 0 9999px rgba(0,0,0,.62)",
            outline: "2px solid var(--accent)",
            cursor: gesto === "mover" ? "grabbing" : "grab",
          }}
          onPointerDown={() => setGesto("mover")}
        >
          {/* Bordes */}
          {(["n", "s", "e", "o"] as const).map((z) => (
            <div
              key={z}
              onPointerDown={(e) => { e.stopPropagation(); setGesto(z); }}
              className="absolute"
              style={{
                background: "var(--accent)",
                ...(z === "n" ? { left: "30%", right: "30%", top: -3, height: 6, cursor: "ns-resize" } : {}),
                ...(z === "s" ? { left: "30%", right: "30%", bottom: -3, height: 6, cursor: "ns-resize" } : {}),
                ...(z === "o" ? { top: "30%", bottom: "30%", left: -3, width: 6, cursor: "ew-resize" } : {}),
                ...(z === "e" ? { top: "30%", bottom: "30%", right: -3, width: 6, cursor: "ew-resize" } : {}),
                borderRadius: 3,
              }}
            />
          ))}
          {/* Esquinas */}
          {MANIJAS.map((m) => (
            <div
              key={m.z}
              onPointerDown={(e) => { e.stopPropagation(); setGesto(m.z); }}
              className="absolute h-3 w-3"
              style={{
                ...m.est,
                margin: -6,
                background: "#fff",
                border: "2px solid var(--accent)",
                borderRadius: 3,
                cursor: m.cur,
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-[#8a97b0]">
        <span>Arrastrá los bordes o el centro</span>
        <button
          onClick={() => { clip.crop = undefined; onCambio(); }}
          className="rounded border border-white/10 px-2 py-0.5 hover:text-white"
        >
          Todo el video
        </button>
      </div>
    </div>
  );
}
