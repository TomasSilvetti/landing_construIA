"use client";

import { useEffect, useRef } from "react";
import { clamp, scrollState, smoothstep, offsetTags } from "./scrollState";
import { SENALADOS } from "./BuildingExperience";
import { T } from "./textos";
import { TextoT } from "./TextoEditable";

/**
 * Etiquetas de precio ancladas a elementos del modelo 3D. Son HTML (no sprites)
 * para que el texto quede nítido y herede la tipografía de la landing; siguen
 * la posición que BuildingExperience proyecta a píxeles cada frame, más el
 * offset fijo de cada una en `offsetTags`.
 */
export default function PriceTags() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const caro = scrollState.saleCaro;
      SENALADOS.forEach((s, i) => {
        const el = refs.current[i];
        if (!el) return;
        const pos = scrollState.tags[s.k];
        const off = offsetTags[s.k] ?? { dx: 0, dy: 0 };
        // Escalonados: salen uno tras otro, no los tres de golpe.
        const k = clamp(smoothstep(caro, 0.18 + i * 0.13, 0.5 + i * 0.13));
        if (!pos || !pos.v || k < 0.01) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          return;
        }
        el.style.visibility = "visible";
        el.style.opacity = String(k);
        el.style.transform =
          `translate(-50%,-50%) translate(${pos.x + off.dx}px, ${pos.y + off.dy}px) ` +
          `scale(${0.86 + k * 0.14})`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[15]" aria-hidden>
      {SENALADOS.map((s, i) => {
        const txt = T.problema.tags[i] ?? { precio: "", tip: "" };
        return (
        <div
          key={s.k}
          ref={(el) => { refs.current[i] = el; }}
          className="absolute left-0 top-0 opacity-0"
          style={{ willChange: "transform, opacity" }}
        >
          <div
            className="flex items-center gap-2.5 rounded-xl border px-3 py-2 backdrop-blur-md"
            style={{
              background: "rgba(40,10,14,.88)",
              borderColor: "rgba(255,95,95,.5)",
              boxShadow: "0 0 0 1px rgba(255,77,77,.15), 0 14px 40px -10px rgba(255,60,60,.5)",
            }}
          >
            <span className="material-symbols-outlined text-[18px]" style={{ color: "#ff6b6b" }}>
              sell
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-bold tabular-nums" style={{ color: "#ff8a8a" }}>
                <TextoT ruta={["problema","tags",String(i),"precio"]} />
              </span>
              <TextoT ruta={["problema","tags",String(i),"tip"]} className="block text-[10px] text-[#c6a3a3]" />
            </span>
          </div>
          {/* Punta que apunta al elemento. */}
          <span
            className="absolute left-1/2 top-full h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-b border-r"
            style={{ background: "rgba(40,10,14,.88)", borderColor: "rgba(255,95,95,.5)" }}
          />
        </div>
        );
      })}
    </div>
  );
}
