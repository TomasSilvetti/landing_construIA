"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollState } from "./scrollState";

gsap.registerPlugin(ScrollTrigger);

/**
 * Integra Lenis (scroll suave con inercia) con el ticker de GSAP en UN solo
 * loop, que es lo que da la fluidez en sitios scroll 3D:
 *  - GSAP.ticker es el único reloj.
 *  - Lenis avanza con ese tiempo.
 *  - cada scroll actualiza ScrollTrigger y nuestro scrollState global.
 *
 * Devuelve nada; setea/limpia todo en el efecto. Respeta prefers-reduced-motion
 * (sin smoothing) vía el flag recibido.
 */
export function useSmoothScroll(reducedMotion: boolean) {
  useEffect(() => {
    const lenis = new Lenis({
      duration: reducedMotion ? 0 : 1.1,
      smoothWheel: !reducedMotion,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    const updateProgress = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      scrollState.progress = max > 0 ? doc.scrollTop / max : 0;
    };

    lenis.on("scroll", () => {
      ScrollTrigger.update();
      updateProgress();
    });

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    updateProgress();

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [reducedMotion]);
}
