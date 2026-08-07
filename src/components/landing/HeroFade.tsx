"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { scrollState, smoothstep } from "./scrollState";

/**
 * Desvanece el hero apenas arranca el scroll, de modo que ya no esté en
 * pantalla cuando entra el "Paso 1" de la secuencia de cómputo. Sin esto los
 * dos titulares se superponen sobre el modelo.
 */
export default function HeroFade({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = ref.current;
      if (el) {
        const vh = window.innerHeight;
        const k = smoothstep(window.scrollY, 0, vh * 0.5);
        el.style.opacity = String(1 - k);
        el.style.transform = `translateY(${-k * vh * 0.12}px)`;
        el.style.visibility = k > 0.99 ? "hidden" : "visible";
        // El modelo entra recién con el scroll: arriba del todo el hero queda
        // limpio, sin la casa detrás del titular.
        scrollState.entradaHero = smoothstep(window.scrollY, vh * 0.04, vh * 0.6);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={ref} style={{ willChange: "transform, opacity" }}>
      {children}
    </div>
  );
}
