"use client";

import { useEffect, useRef } from "react";
import { scrollState, lerp, clamp } from "./scrollState";

// Modelo de Sketchfab a embeber (Residential Building, fotogrametría, by Burki).
const MODEL_UID = "eb8e2f9902864d4fba4596f18e57ac53";
const VIEWER_SCRIPT = "https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js";

declare global {
  interface Window {
    Sketchfab?: new (version: string, iframe: HTMLIFrameElement) => {
      init: (uid: string, opts: Record<string, unknown>) => void;
    };
  }
}

type Vec3 = [number, number, number];

/**
 * Embebe el visor de Sketchfab y dirige su cámara con el scroll (Viewer API).
 * El modelo es HD (fotogrametría) y lo streamea Sketchfab — no se descarga.
 * Órbita acotada alrededor del frente + zoom según el progreso del scroll.
 */
export default function SketchfabScene() {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let raf = 0;
    let disposed = false;

    const loadScript = () =>
      new Promise<void>((resolve, reject) => {
        if (window.Sketchfab) return resolve();
        const s = document.createElement("script");
        s.src = VIEWER_SCRIPT;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("No se pudo cargar el visor de Sketchfab"));
        document.head.appendChild(s);
      });

    loadScript()
      .then(() => {
        if (disposed || !window.Sketchfab) return;
        const client = new window.Sketchfab("1.12.1", iframe);
        client.init(MODEL_UID, {
          autostart: 1,
          preload: 1,
          ui_infos: 0,
          ui_controls: 0,
          ui_stop: 0,
          ui_inspector: 0,
          ui_watermark_link: 0,
          ui_annotations: 0,
          ui_help: 0,
          ui_settings: 0,
          ui_vr: 0,
          ui_ar: 0,
          ui_fullscreen: 0,
          ui_hint: 0,
          scrollwheel: 0,
          dnt: 1,
          transparent: 1,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          success: (api: any) => {
            api.start();
            api.addEventListener("viewerready", () => {
              // Cámara base = la que define el autor.
              api.getCameraLookAt((err: unknown, cam: { position: Vec3; target: Vec3 }) => {
                if (err) return;
                const target = cam.target;
                const off: Vec3 = [
                  cam.position[0] - target[0],
                  cam.position[1] - target[1],
                  cam.position[2] - target[2],
                ];
                let last = -1;
                const loop = () => {
                  const p = scrollState.progress;
                  if (Math.abs(p - last) > 0.002) {
                    last = p;
                    // Órbita acotada alrededor del eje vertical (Z-up Sketchfab),
                    // siempre mostrando el frente, + zoom suave.
                    const az = (p - 0.5) * 0.9; // ±0.45 rad ≈ ±26°
                    const zoom = lerp(1.25, 0.82, clamp(p));
                    const c = Math.cos(az);
                    const s = Math.sin(az);
                    const eye: Vec3 = [
                      target[0] + (off[0] * c - off[1] * s) * zoom,
                      target[1] + (off[0] * s + off[1] * c) * zoom,
                      target[2] + off[2] * zoom,
                    ];
                    api.setCameraLookAt(eye, target, 0.25);
                  }
                  raf = requestAnimationFrame(loop);
                };
                raf = requestAnimationFrame(loop);
              });
            });
          },
          error: () => {
            // Silencioso: si falla, queda el fondo de ScrollBackground.
          },
        });
      })
      .catch(() => {});

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-0" style={{ pointerEvents: "none" }} aria-hidden>
      <iframe
        ref={iframeRef}
        title="Edificio 3D"
        className="h-full w-full"
        allow="autoplay; fullscreen; xr-spatial-tracking"
        style={{ border: 0 }}
      />
    </div>
  );
}
