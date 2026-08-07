"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSmoothScroll } from "./useSmoothScroll";
import ScrollBackground from "./ScrollBackground";
import RielModulos from "./RielModulos";
import SecuenciaComputo from "./SecuenciaComputo";
import SolucionDivina from "./SolucionDivina";
import ProblemaFijo from "./ProblemaFijo";
import HeroFade from "./HeroFade";
import PriceTags from "./PriceTags";
import CtaFinal from "./CtaFinal";
import ModalDemo from "./ModalDemo";
import EditorTextos from "./EditorTextos";
import EditorVideos from "./EditorVideos";
import BarraRespaldo from "./BarraRespaldo";
import { cargarTodo, cargarDelServidor } from "./respaldo";
import { Nav, ProgressBar, Hero } from "./sections";

// Motor de fondo de la landing:
//   "sketchfab" → embebe el modelo HD de Sketchfab + cámara dirigida por scroll.
//   "sequence"  → Camino B: secuencia HD pre-renderizada scrolleable (Apple style).
//   "webgl"     → Camino A: 3D real-time (checkpoint en docs-privados/checkpoints).
const ENGINE: "sketchfab" | "sequence" | "webgl" = "webgl";

// Solo en cliente y bajo demanda (no bloquea el LCP).
const ScrollScene = dynamic(() => import("./ScrollScene"), { ssr: false });
const SequenceScene = dynamic(() => import("./SequenceScene"), { ssr: false });
const SketchfabScene = dynamic(() => import("./SketchfabScene"), { ssr: false });

/** Fallback decorativo cuando no conviene renderizar WebGL. */
function StaticBackdrop() {
  return (
    <div className="fixed inset-0 -z-0" aria-hidden>
      <div className="absolute inset-0 blueprint-grid" />
      <div
        className="absolute left-1/2 top-1/3 h-[60vh] w-[60vh] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 70%)" }}
      />
    </div>
  );
}

export default function LandingClient() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [enable3D, setEnable3D] = useState(false);
  const [decided, setDecided] = useState(false);
  // Contador que fuerza el repintado cuando el editor toca un texto.
  const [, redibujar] = useState(0);

  useEffect(() => {
    // Primero lo del navegador (instantáneo) y después lo publicado, que es
    // la fuente de verdad para cualquier visitante.
    cargarTodo();
    cargarDelServidor().then((hubo) => { if (hubo) redibujar((n) => n + 1); });
    const alCambiar = () => redibujar((n) => n + 1);
    window.addEventListener("textos-cambiaron", alCambiar);
    window.addEventListener("videos-cambiaron", alCambiar);
    return () => {
      window.removeEventListener("textos-cambiaron", alCambiar);
      window.removeEventListener("videos-cambiaron", alCambiar);
    };
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // WebGL en pantallas chicas (mobile) suele costar batería/fluidez → fallback.
    const bigEnough = window.innerWidth >= 768;
    let webgl = false;
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
    setReducedMotion(reduce);
    setEnable3D(!reduce && bigEnough && webgl);
    setDecided(true);
  }, []);

  useSmoothScroll(reducedMotion);

  return (
    <>
      <ScrollBackground />
      <ProgressBar />
      <Nav />

      {decided &&
        (ENGINE === "sketchfab" ? (
          <SketchfabScene />
        ) : ENGINE === "sequence" ? (
          <SequenceScene />
        ) : enable3D ? (
          <ScrollScene />
        ) : (
          <StaticBackdrop />
        ))}

      {decided && enable3D && <PriceTags />}
      <EditorTextos />
      <EditorVideos />
      <BarraRespaldo />
      <ModalDemo />

      {/* Capa de contenido por encima del Canvas fijo. */}
      <main className="relative z-10">
        <HeroFade>
          <Hero />
        </HeroFade>
        <SecuenciaComputo />
        <ProblemaFijo />
        <SolucionDivina />
        {/* Tras la solución (mundo claro) vuelve el oscuro: los módulos. */}
        <RielModulos />
        {/* Cierre: el lab computando + la demo. Nada más después. */}
        <CtaFinal />
      </main>
    </>
  );
}
