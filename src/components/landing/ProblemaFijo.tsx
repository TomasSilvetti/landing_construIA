"use client";

import { useEffect, useRef } from "react";
import { clamp, scrollState, smoothstep } from "./scrollState";
import { T } from "./textos";
import { TextoT } from "./TextoEditable";

const ICONOS = ["schedule", "scatter_plot", "trending_down", "visibility_off"];
/** Se arma en el render, no al importar: ver nota en RielModulos. */
const dolores = () => T.problema.dolores.map((d, i) => ({ ...d, i: ICONOS[i] }));

/** Cuánto scroll ocupa el bloque. La meseta se lleva la mayor parte. */
const ALTO_VH = 300;

export default function ProblemaFijo() {
  const secRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const sec = secRef.current;
      const pin = pinRef.current;
      if (!sec || !pin) { raf = requestAnimationFrame(loop); return; }

      const recorrido = sec.offsetHeight - window.innerHeight;
      const q = clamp((window.scrollY - sec.offsetTop) / recorrido);

      // Entra (0→.12) · SE QUEDA QUIETA (.12→.84) · sale corto y rápido (.84→.98)
      // La salida se corre casi al final para no dejar scroll muerto entre las
      // tarjetas y la sección de la solución.
      const entra = smoothstep(q, 0, 0.12);
      const sale = smoothstep(q, 0.84, 0.98);

      const vis = entra * (1 - sale);
      pin.style.opacity = String(vis);
      // Viaje de salida corto: apenas se despega hacia arriba y se desvanece.
      pin.style.transform = `translateY(${(1 - entra) * 26 - sale * 90}px)`;
      pin.style.visibility = vis < 0.01 ? "hidden" : "visible";

      // El modelo se enciende en rojo durante toda la meseta.
      scrollState.saleCaro = entra * (1 - smoothstep(q, 0.86, 1));
      // Y al salir, la cámara se abre y el fondo vira a claro para la solución.
      scrollState.salidaProblema = smoothstep(q, 0.84, 1);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section ref={secRef} data-problema className="relative" style={{ height: `${ALTO_VH}vh` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden px-6">
        <div
          ref={pinRef}
          className="max-w-2xl opacity-0"
          style={{ willChange: "transform, opacity" }}
        >
          <h2 className="font-display text-4xl sm:text-5xl">
            <TextoT ruta={["problema","h2a"]} /><TextoT ruta={["problema","h2destacado"]} className="text-gradient-rojo" /><TextoT ruta={["problema","h2b"]} />
          </h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {dolores().map((x, n) => (
              <div key={x.t} className="rounded-2xl p-6 glass-rojo">
                <span className="material-symbols-outlined text-3xl" style={{ color: "#ff7a6b" }}>
                  {x.i}
                </span>
                <TextoT as="h3" ruta={["problema","dolores",String(n),"t"]} className="mt-4 text-lg font-semibold" />
                <TextoT as="p" multilinea ruta={["problema","dolores",String(n),"d"]} className="mt-2 text-sm text-[#c6a3a3]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
