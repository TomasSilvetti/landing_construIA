"use client";

import { useEffect, useRef, useState } from "react";
import { scrollState, clamp } from "./scrollState";

// Configuración de la secuencia pre-renderizada.
// Cuando reemplaces los frames de prueba por el render HD real, ajustá COUNT.
const FRAME_COUNT = 150;
const framePath = (i: number) =>
  `/landing-frames/frame_${String(i).padStart(4, "0")}.webp`;

/**
 * Player de secuencia de imágenes dirigido por scroll ("video scrolleable",
 * estilo Apple). Precarga los frames y dibuja en un canvas el que corresponde a
 * scrollState.progress. Da calidad de render offline con rendimiento de imagen.
 */
export default function SequenceScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<HTMLImageElement[]>([]);
  const [loaded, setLoaded] = useState(0);

  // Precarga.
  useEffect(() => {
    let cancelled = false;
    let done = 0;
    const imgs: HTMLImageElement[] = [];
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      img.src = framePath(i);
      img.onload = img.onerror = () => {
        if (cancelled) return;
        done++;
        setLoaded(done);
      };
      imgs[i - 1] = img;
    }
    framesRef.current = imgs;
    return () => {
      cancelled = true;
    };
  }, []);

  // Dibujo: cover-fit del frame actual, en loop de rAF.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let lastIndex = -1;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      lastIndex = -1; // forzar redibujo
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const frames = framesRef.current;
      const idx = clamp(
        Math.round(scrollState.progress * (FRAME_COUNT - 1)),
        0,
        FRAME_COUNT - 1,
      );
      if (idx !== lastIndex && frames[idx]?.complete && frames[idx].naturalWidth) {
        lastIndex = idx;
        const img = frames[idx];
        const cw = canvas.width;
        const ch = canvas.height;
        const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const pct = Math.round((loaded / FRAME_COUNT) * 100);

  return (
    <div className="fixed inset-0 -z-0" aria-hidden>
      <canvas ref={canvasRef} className="h-full w-full" />
      {loaded < FRAME_COUNT && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 mono text-xs text-[var(--muted)]">
          Cargando escena {pct}%
        </div>
      )}
    </div>
  );
}
