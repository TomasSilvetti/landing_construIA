"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollState, smoothstep } from "./scrollState";

// Altura del suelo: coincide con la base del edificio cuando se asienta.
const GROUND_Y = -2.4;
const LAKE_CENTER = new THREE.Vector2(-11, -6);

/** RNG determinista (LCG) para que el barrio sea siempre igual entre renders. */
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Tree = { x: number; z: number; s: number; dark: boolean };
type House = { x: number; z: number; rot: number; wall: string; roof: string };

/**
 * Paisaje de un barrio prolijo y arbolado con lago. Crece (escala 0→1) en el
 * tramo final del scroll, justo cuando el edificio vuelve al centro y se asienta
 * en su lote. Suelo, lote con cerco vivo, entrada, lago, árboles y casitas.
 */
export default function Landscape() {
  const groupRef = useRef<THREE.Group>(null);

  const { trees, houses } = useMemo(() => {
    const rng = makeRng(20260629);
    const trees: Tree[] = [];
    let guard = 0;
    while (trees.length < 30 && guard++ < 400) {
      const r = 8 + rng() * 18;
      const a = rng() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (new THREE.Vector2(x, z).distanceTo(LAKE_CENTER) < 7) continue; // no en el lago
      if (Math.abs(x) < 2.4 && z > 3) continue; // no tapar la entrada
      trees.push({ x, z, s: 0.7 + rng() * 0.9, dark: rng() > 0.5 });
    }

    const walls = ["#e9e3d5", "#dfe4ea", "#ead9c4"];
    const roofs = ["#b5532f", "#5a6b7a", "#9a6b3f"];
    const houses: House[] = [];
    guard = 0;
    while (houses.length < 7 && guard++ < 200) {
      const r = 13 + rng() * 11;
      const a = rng() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (new THREE.Vector2(x, z).distanceTo(LAKE_CENTER) < 8) continue;
      houses.push({
        x,
        z,
        rot: Math.atan2(-z, -x),
        wall: walls[Math.floor(rng() * walls.length)],
        roof: roofs[Math.floor(rng() * roofs.length)],
      });
    }
    return { trees, houses };
  }, []);

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    // Aparece DESPUÉS de que el edificio terminó de construirse (≈0.5).
    // Antes de eso permanece oculto: solo se ve el edificio.
    const landT = smoothstep(scrollState.progress, 0.55, 0.92);
    const s = Math.max(0.0001, landT);
    g.scale.setScalar(s);
    g.visible = landT > 0.001;
  });

  return (
    <group ref={groupRef} scale={0.0001}>
      {/* Césped general (disco grande) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow>
        <circleGeometry args={[34, 64]} />
        <meshStandardMaterial color="#4f9d52" roughness={1} />
      </mesh>

      {/* Lote: césped más claro donde se asienta el edificio */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.01, 0]} receiveShadow>
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial color="#67b96a" roughness={1} />
      </mesh>

      {/* Entrada / camino al frente del lote */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.02, 5.2]}>
        <planeGeometry args={[1.6, 4]} />
        <meshStandardMaterial color="#cfc7b5" roughness={1} />
      </mesh>

      {/* Cerco vivo perimetral del lote */}
      {[
        { p: [0, GROUND_Y + 0.25, -3.4] as const, s: [7, 0.5, 0.3] as const },
        { p: [-3.4, GROUND_Y + 0.25, 0] as const, s: [0.3, 0.5, 7] as const },
        { p: [3.4, GROUND_Y + 0.25, 0] as const, s: [0.3, 0.5, 7] as const },
      ].map((h, i) => (
        <mesh key={i} position={h.p}>
          <boxGeometry args={h.s} />
          <meshStandardMaterial color="#356b39" roughness={1} />
        </mesh>
      ))}

      {/* Lago */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[LAKE_CENTER.x, GROUND_Y + 0.02, LAKE_CENTER.y]}
        scale={[1.7, 1, 1]}
      >
        <circleGeometry args={[6, 48]} />
        <meshStandardMaterial color="#3b82c4" roughness={0.12} metalness={0.1} />
      </mesh>

      {/* Árboles */}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, GROUND_Y, t.z]} scale={t.s}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.12, 0.16, 1, 6]} />
            <meshStandardMaterial color="#6b4a2b" roughness={1} />
          </mesh>
          <mesh position={[0, 1.7, 0]} castShadow>
            <coneGeometry args={[1.05, 2.3, 8]} />
            <meshStandardMaterial color={t.dark ? "#2f7d4f" : "#3c9a5c"} roughness={1} />
          </mesh>
        </group>
      ))}

      {/* Casitas del barrio */}
      {houses.map((h, i) => (
        <group key={i} position={[h.x, GROUND_Y, h.z]} rotation={[0, h.rot, 0]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <boxGeometry args={[2, 1.4, 1.6]} />
            <meshStandardMaterial color={h.wall} roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[1.5, 1, 4]} />
            <meshStandardMaterial color={h.roof} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
