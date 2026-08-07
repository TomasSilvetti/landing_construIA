"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";
import BuildingExperience from "./BuildingExperience";
import { scrollState } from "./scrollState";

/**
 * La escena ya no tiene animación propia: todo depende del scroll. Así que se
 * renderiza bajo demanda y sólo cuando el progreso cambió — con la página quieta
 * el costo de GPU es cero. Los primeros segundos se pide siempre, para no
 * depender de que cada carga asíncrona (HDRI, .glb) invalide por su cuenta.
 */
function RenderBajoDemanda() {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let raf = 0;
    let anterior = Number.NaN;
    let anteriorOculto = Number.NaN;
    let anteriorComputo = Number.NaN;
    const arranque = performance.now();
    const loop = () => {
      const { progress, computo } = scrollState;
      // saleCaro entra en la clave porque anima el rojo latiendo y los tags,
      // que se mueven aunque el scroll esté quieto.
      // saleCaro y entradaHero entran en la clave para que sus animaciones
      // repinten aunque `progress` no haya cambiado de valor.
      const ocultar3D = Math.max(scrollState.ocultar3D, scrollState.ocultarSolucion)
        - scrollState.saleCaro * 1e-6
        - scrollState.entradaHero * 1e-6;
      if (
        progress !== anterior ||
        ocultar3D !== anteriorOculto ||
        computo !== anteriorComputo ||
        // Durante "sale caro" se pide siempre: el rojo late, los tags se mueven
        // y la calibración cambia el encuadre con el scroll quieto.
        scrollState.saleCaro > 0.02 ||
        performance.now() - arranque < 2500
      ) {
        anterior = progress;
        anteriorOculto = ocultar3D;
        anteriorComputo = computo;
        invalidate();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [invalidate]);

  return null;
}

/**
 * Canvas fijo a pantalla completa, detrás del contenido scrolleable.
 * pointer-events: none → el scroll y los clicks pasan al contenido HTML.
 *
 * Se desvanece cuando entra el riel de módulos (scrollState.ocultar3D) y, una
 * vez invisible, corta el render loop: sin esto el WebGL seguiría consumiendo
 * GPU durante las ~14 pantallas del riel.
 */
export default function ScrollScene() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [apagado, setApagado] = useState(false);

  useEffect(() => {
    let raf = 0;
    let ultimo = false;
    const loop = () => {
      const el = wrapRef.current;
      if (el) {
        const o = 1 - Math.max(scrollState.ocultar3D, scrollState.ocultarSolucion);
        el.style.opacity = String(o);
        const off = o <= 0.01;
        if (off !== ultimo) {
          ultimo = off;
          setApagado(off);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={wrapRef}
      className="fixed inset-0 -z-0"
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <Canvas
        /* Sin shadow map: con ~1000 mallas costaba más que todo lo demás.
           La sombra la aporta ContactShadows, que usa su propio pase. */
        frameloop={apagado ? "never" : "demand"}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [1.63, 0.88, -1.44], fov: 45 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
      >
        <RenderBajoDemanda />
        <Suspense fallback={null}>
          {/* HDRI real: ilumina y aporta reflejos → look mucho menos "plano". */}
          <Environment files="/hdri/sky.hdr" environmentIntensity={0.85} />
          <BuildingExperience />
        </Suspense>
      </Canvas>
    </div>
  );
}
