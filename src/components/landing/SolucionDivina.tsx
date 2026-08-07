"use client";

import { useEffect, useRef } from "react";
import { clamp, smoothstep } from "./scrollState";
import { T } from "./textos";
import { TextoT } from "./TextoEditable";

/**
 * El momento de la salvación: la sección se ancla (sticky) y se queda quieta un
 * buen tramo de scroll mientras el texto flota sobre un resplandor dorado con
 * rayos girando. Entra desde el desenfoque, permanece, y recién se va.
 *
 * El alto de la sección define cuánto "dura" la permanencia.
 */
const ALTO_VH = 240;

export default function SolucionDivina() {
  const secRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const rayosRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const sec = secRef.current;
      const pin = pinRef.current;
      if (!sec || !pin) { raf = requestAnimationFrame(loop); return; }

      const vh = window.innerHeight;
      const recorrido = sec.offsetHeight - vh;
      const q = clamp((window.scrollY - sec.offsetTop) / recorrido);

      // Entra rápido (0→.08) · se queda quieta (.08→.68) · se va (.68→.88),
      // dejando un respiro antes de que arranque el riel de videos.
      const entra = smoothstep(q, 0, 0.08);
      const sale = smoothstep(q, 0.68, 0.88);
      const vis = entra * (1 - sale);

      pin.style.opacity = String(vis);
      pin.style.transform =
        `scale(${0.94 + entra * 0.06 + sale * 0.05}) translateY(${(1 - entra) * 26 - sale * 30}px)`;
      pin.style.filter = `blur(${(1 - entra) * 10 + sale * 6}px)`;
      pin.style.visibility = vis < 0.01 ? "hidden" : "visible";

      // El resplandor respira y los rayos giran solo mientras está presente.
      const halo = haloRef.current, rayos = rayosRef.current;
      const t = performance.now() / 1000;
      if (halo) {
        halo.style.opacity = String(vis * (0.55 + Math.sin(t * 0.8) * 0.12));
        halo.style.transform = `translate(-50%,-50%) scale(${1 + Math.sin(t * 0.6) * 0.05})`;
      }
      if (rayos) {
        rayos.style.opacity = String(vis * 0.5);
        rayos.style.transform = `translate(-50%,-50%) rotate(${t * 2.2}deg)`;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section
      ref={secRef}
      id="producto"
      data-solucion
      className="relative"
      style={{ height: `${ALTO_VH}vh` }}
    >
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden px-6">
        {/* Rayos: abanico cónico enmascarado en círculo, girando muy lento. */}
        <div
          ref={rayosRef}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[150vmax] w-[150vmax] opacity-0"
          style={{
            background:
              "repeating-conic-gradient(from 0deg, rgba(224,167,44,.20) 0deg 3deg, transparent 3deg 11deg)",
            maskImage: "radial-gradient(circle, #000 4%, rgba(0,0,0,.5) 22%, transparent 52%)",
            WebkitMaskImage: "radial-gradient(circle, #000 4%, rgba(0,0,0,.5) 22%, transparent 52%)",
          }}
          aria-hidden
        />
        {/* Resplandor cálido detrás del texto. */}
        <div
          ref={haloRef}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[85vh] w-[85vh] rounded-full opacity-0 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(255,207,92,.55), rgba(224,167,44,.18) 45%, transparent 70%)" }}
          aria-hidden
        />

        <div ref={pinRef} className="relative z-10 max-w-3xl text-center opacity-0" style={{ willChange: "transform, opacity, filter" }}>
          <TextoT ruta={["solucion","kicker"]} className="mono text-xs uppercase tracking-[.3em]"
            style={{ color: "#b8860b" }} />
          <h2 className="mt-5 font-display text-[clamp(44px,7vw,96px)] leading-[0.95]">
            <TextoT ruta={["solucion","h2a"]} />
            <br />
            <TextoT ruta={["solucion","h2destacado"]} className="text-gradient-oro" />
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-[clamp(17px,1.4vw,21px)] leading-relaxed text-[var(--muted)]">
            <TextoT ruta={["solucion","p"]} multilinea />
          </p>
        </div>
      </div>
    </section>
  );
}
