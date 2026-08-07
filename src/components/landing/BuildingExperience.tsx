"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { scrollState, lerp, range, smoothstep, RUBROS, GRIS_OTROS, rubroDe, encuadreCaro } from "./scrollState";

const MODEL_URL = "/models/schultz.glb";
useGLTF.preload(MODEL_URL);

/** Encuadre elegido a mano en la herramienta de recorte, reescalado de la
 *  caja de 6 unidades del visor a las 4.4 con las que se monta acá. */
export const VISTA = {
  position: new THREE.Vector3(1.0501, 0.5647, -0.9269),
  fov: 45,
};

/* ---------------------------------------------------------------- tramos --- */
// Del progreso del riel de cómputo (0→1) a cada gesto.
const DESARMA: [number, number] = [0.20, 0.42];   // sólido → trazos
const PINTA: [number, number] = [0.50, 0.72];     // trazos → color por rubro
const ARRIBA = new THREE.Vector3(0, 1, 0);

type Pieza = { mesh: THREE.Mesh; rubro: string | null };

/** Lo que se señala en "sale caro": lo que se paga de más por no computar. */
/** Solo las claves: el precio y la nota se leen de T al pintar, para que las
 *  ediciones del editor de textos se vean sin recargar. */
export const SENALADOS = [
  { k: "ventana", nom: "Ventana 2º piso" },
  { k: "techo",   nom: "Cubierta" },
  { k: "muebles", nom: "Equipamiento" },
];

/** ¿Esta malla es uno de los elementos señalados? */
function senaladoDe(mesh: THREE.Mesh, alturaVentana: number): string | null {
  const n = (mesh.name ?? "").toLowerCase();
  if (n.includes("ifcfurnishing")) return "muebles";
  if (n.includes("roof") || n.includes("dach")) return "techo";
  if (n.includes("ifcslab") && n.includes("roof")) return "techo";
  if (n.includes("ifcwindow")) {
    // Solo las del piso alto: las de planta baja no son "la del segundo piso".
    const bb = new THREE.Box3().setFromObject(mesh);
    return bb.min.y > alturaVentana ? "ventana" : null;
  }
  return null;
}

type Built = {
  raiz: THREE.Object3D;
  piezas: Pieza[];
  /** Materiales originales únicos: se les toca la opacidad una sola vez. */
  matsOrig: THREE.Material[];
  matsRubro: Record<string, THREE.MeshStandardMaterial>;
  /** Centro en mundo de cada grupo señalado: ahí se cuelga su price tag. */
  anclas: Record<string, THREE.Vector3>;
  minY: number;
};

/* Construye el modelo una vez: materiales de rubro + índice de piezas. */
function build(scene: THREE.Object3D): Built {
  const raiz = scene.clone(true);

  const box = new THREE.Box3().setFromObject(raiz);
  const size = new THREE.Vector3();
  const centro = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(centro);
  const esc = 4.4 / Math.max(size.x, size.y, size.z);
  raiz.scale.setScalar(esc);
  raiz.position.set(-centro.x * esc, -centro.y * esc, -centro.z * esc);
  raiz.updateMatrixWorld(true);

  const matsRubro: Record<string, THREE.MeshStandardMaterial> = {};
  for (const [r, { c }] of Object.entries(RUBROS)) {
    matsRubro[r] = new THREE.MeshStandardMaterial({
      color: c, roughness: 0.72, metalness: 0.04, transparent: true, opacity: 0,
    });
  }
  matsRubro.__otros = new THREE.MeshStandardMaterial({
    color: GRIS_OTROS, roughness: 0.85, transparent: true, opacity: 0,
  });
  // Rojo del dolor: emisivo para que se lea aunque quede en sombra.
  matsRubro.__caro = new THREE.MeshStandardMaterial({
    color: "#ff4d4d", emissive: "#c81e1e", emissiveIntensity: 0.55,
    roughness: 0.55, metalness: 0.02, transparent: true, opacity: 0,
  });

  const piezas: Pieza[] = [];
  const vistos = new Set<THREE.Material>();
  const matsOrig: THREE.Material[] = [];

  raiz.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    // Sin sombras por malla: con ~1000 objetos el shadow map cuesta más que
    // todo el resto junto. La sombra la pone ContactShadows.
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const rubro = rubroDe(mesh.name) ?? rubroDe(mesh.parent?.name ?? "");
    mesh.userData.rubro = rubro;
    mesh.userData.modo = "orig";

    const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material;
    if (!vistos.has(mat)) {
      vistos.add(mat);
      matsOrig.push(mat);
    }
    mesh.userData.matOrig = mat;
    mesh.material = mat;
    piezas.push({ mesh, rubro });
  });

  const vivas = quitarEnterrados(piezas);

  // Marcar los elementos que se señalan en "sale caro". El umbral de altura
  // separa las ventanas del piso alto de las de planta baja.
  const cajaTodo = new THREE.Box3().setFromObject(raiz);
  const corte = cajaTodo.min.y + (cajaTodo.max.y - cajaTodo.min.y) * 0.52;
  const anclas: Record<string, THREE.Vector3> = {};
  const cajas: Record<string, THREE.Box3> = {};
  // El equipamiento se ancla SOLO al mobiliario de planta baja: es el que se ve
  // (las sillas y la sombrilla del patio). Promediar todo lo llevaba al techo.
  const patio: THREE.Vector3[] = [];
  const cen = new THREE.Vector3();

  for (const p of vivas) {
    const s = senaladoDe(p.mesh, corte);
    p.mesh.userData.senalado = s;
    if (!s) continue;
    const bb = new THREE.Box3().setFromObject(p.mesh);
    if (s === "muebles") {
      bb.getCenter(cen);
      if (cen.y < corte) patio.push(cen.clone());
      continue;
    }
    cajas[s] = cajas[s] ? cajas[s].union(bb) : bb.clone();
  }
  for (const k in cajas) anclas[k] = cajas[k].getCenter(new THREE.Vector3());

  if (patio.length) {
    const c = new THREE.Vector3();
    for (const v of patio) c.add(v);
    c.divideScalar(patio.length);
    c.y += 0.35;                       // por encima de las sillas, no adentro
    anclas.muebles = c;
  }

  return { raiz, piezas: vivas, matsOrig, matsRubro, anclas, minY: -(size.y * esc) / 2 };
}

/**
 * El arquitecto dejó piezas DEBAJO del terreno, confiando en que este las tapa.
 * En cuanto el modelo se vuelve translúcido dejan de estar tapadas y aparecen
 * flotando. Se detectan tirando un rayo hacia arriba desde el punto más alto de
 * cada pieza: si en el camino se cruza con el terreno, está enterrada.
 */
function quitarEnterrados(piezas: Pieza[]): Pieza[] {
  const bb = new THREE.Box3();

  // El terreno es, por lejos, la malla con mayor huella en planta.
  let terreno: THREE.Mesh | null = null;
  let mayor = 0;
  for (const { mesh } of piezas) {
    bb.setFromObject(mesh);
    const huella = (bb.max.x - bb.min.x) * (bb.max.z - bb.min.z);
    if (huella > mayor) { mayor = huella; terreno = mesh; }
  }
  if (!terreno) return piezas;

  const ray = new THREE.Raycaster();
  const arriba = new THREE.Vector3(0, 1, 0);
  const origen = new THREE.Vector3();
  const quedan: Pieza[] = [];

  for (const p of piezas) {
    if (p.mesh === terreno) { quedan.push(p); continue; }
    bb.setFromObject(p.mesh);
    origen.set((bb.min.x + bb.max.x) / 2, bb.max.y + 1e-4, (bb.min.z + bb.max.z) / 2);
    ray.set(origen, arriba);
    if (ray.intersectObject(terreno, false).length > 0) {
      p.mesh.parent?.remove(p.mesh);   // enterrada: no se dibuja ni genera aristas
      continue;
    }
    quedan.push(p);
  }
  return quedan;
}

/* --------------------------------------------------------------- aristas --- */
/** Las aristas de las ~1000 mallas fusionadas en UN objeto con color por
 *  vértice. Se arma en tandas para no congelar el hilo principal. */
function useAristas(built: Built | null) {
  const ref = useRef<THREE.LineSegments | null>(null);

  useEffect(() => {
    if (!built) return;
    let cancelado = false;
    const geos: THREE.BufferGeometry[] = [];
    let i = 0;

    // Las aristas se hornean RELATIVAS a `raiz`, no en coordenadas de mundo:
    // el grupo se mueve (entrada del hero, corrimiento de "sale caro") y si se
    // usara matrixWorld ese desplazamiento quedaría grabado y se aplicaría dos
    // veces, dibujando una segunda casa fantasma.
    built.raiz.updateMatrixWorld(true);
    const aRaiz = new THREE.Matrix4().copy(built.raiz.matrixWorld).invert();
    const rel = new THREE.Matrix4();

    const tanda = () => {
      if (cancelado) return;
      const hasta = Math.min(i + 80, built.piezas.length);
      for (; i < hasta; i++) {
        const { mesh, rubro } = built.piezas[i];
        if (rubro === "__mueble") continue;      // los muebles no se dibujan
        const e = new THREE.EdgesGeometry(mesh.geometry, 30);
        e.applyMatrix4(rel.multiplyMatrices(aRaiz, mesh.matrixWorld));
        const col = new THREE.Color(rubro && RUBROS[rubro] ? RUBROS[rubro].c : GRIS_OTROS);
        const n = e.attributes.position.count;
        const arr = new Float32Array(n * 3);
        for (let k = 0; k < n; k++) { arr[k*3] = col.r; arr[k*3+1] = col.g; arr[k*3+2] = col.b; }
        e.setAttribute("color", new THREE.BufferAttribute(arr, 3));
        geos.push(e);
      }
      if (i < built.piezas.length) { setTimeout(tanda, 0); return; }

      const geo = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!geo || cancelado) return;
      const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
        vertexColors: true, transparent: true, opacity: 0,
      }));
      ls.frustumCulled = false;
      ls.name = "__aristas";
      // StrictMode monta los efectos dos veces en desarrollo: si quedó una
      // pasada anterior colgada, se descarta antes de agregar la nueva.
      for (const viejo of built.raiz.children.filter((o) => o.name === "__aristas")) {
        built.raiz.remove(viejo);
        (viejo as THREE.LineSegments).geometry.dispose();
        ((viejo as THREE.LineSegments).material as THREE.Material).dispose();
      }
      // Hijo de `raiz` (no del grupo): así hereda su transform una sola vez.
      built.raiz.add(ls);
      ref.current = ls;
    };
    setTimeout(tanda, 120);   // deja pasar el primer render

    return () => {
      cancelado = true;
      const ls = ref.current;
      if (ls) { ls.parent?.remove(ls); ls.geometry.dispose(); (ls.material as THREE.Material).dispose(); }
      ref.current = null;
    };
  }, [built]);

  return ref;
}

/* ----------------------------------------------------------- componente --- */

export default function BuildingExperience() {
  const { scene } = useGLTF(MODEL_URL);

  const builtRef = useRef<Built | null>(null);
  if (builtRef.current === null) builtRef.current = build(scene);
  const built = builtRef.current;

  const groupRef = useRef<THREE.Group>(null);
  const aristas = useAristas(built);
  const { camera, size } = useThree();
  const proy = useRef(new THREE.Vector3()).current;
  const corr = useRef(new THREE.Vector3()).current;
  // Estado de transparencia ya aplicado, para no recompilar shaders por frame.
  const transp = useRef({ orig: true, color: true });

  useFrame(() => {
    const b = builtRef.current;
    const g = groupRef.current;
    if (!b || !g) return;
    const p = scrollState.computo;

    const desarma = smoothstep(p, DESARMA[0], DESARMA[1]);
    const pinta = smoothstep(p, PINTA[0], PINTA[1]);

    // Opacidades: se tocan los ~60 materiales compartidos, no las 1000 mallas.
    const opOrig = 1 - desarma;
    const opColor = pinta * 0.97;

    // Transparente SÍ, pero con depthWrite: sin el z-buffer las ~1000 mallas se
    // ordenan por objeto y no por píxel, y como se interpenetran, las caras de
    // atrás se pintan sobre las de adelante (la casa parecía partirse).
    const tOrig = opOrig > 0.001 && opOrig < 0.999;
    if (tOrig !== transp.current.orig) {
      transp.current.orig = tOrig;
      for (const m of b.matsOrig) { m.transparent = tOrig; m.depthWrite = true; m.needsUpdate = true; }
    }
    const tColor = opColor > 0.001 && opColor < 0.969;
    if (tColor !== transp.current.color) {
      transp.current.color = tColor;
      for (const k in b.matsRubro) {
        const m = b.matsRubro[k];
        m.transparent = tColor; m.depthWrite = true; m.needsUpdate = true;
      }
    }

    for (const m of b.matsOrig) (m as THREE.MeshStandardMaterial).opacity = opOrig;
    for (const k in b.matsRubro) b.matsRubro[k].opacity = tColor ? opColor : 1;

    // El swap de material es caro: solo al cruzar el umbral, no por frame.
    const modo = pinta > 0 ? "color" : "orig";
    for (const { mesh, rubro } of b.piezas) {
      if (mesh.userData.modo !== modo) {
        mesh.userData.modo = modo;
        mesh.material = modo === "color"
          ? (rubro && rubro !== "__mueble" ? (b.matsRubro[rubro] ?? b.matsRubro.__otros) : b.matsRubro.__otros)
          : (mesh.userData.matOrig as THREE.Material);
      }
      // El mobiliario se desvanece y no vuelve: no es obra, no se computa.
      if (rubro === "__mueble") mesh.visible = modo === "orig" && opOrig > 0.01;
      else mesh.visible = modo === "color" ? opColor > 0.01 : opOrig > 0.01;
    }

    const ls = aristas.current;
    if (ls) (ls.material as THREE.LineBasicMaterial).opacity = desarma * (1 - pinta * 0.55);

    /* --- "Sale caro": enciende en rojo lo señalado --------------------- */
    const caro = scrollState.saleCaro;
    const matCaro = b.matsRubro.__caro;
    matCaro.opacity = caro * 0.96;
    matCaro.emissiveIntensity = 0.35 + Math.sin(performance.now() / 420) * 0.2 * caro;
    if (caro > 0.02) {
      for (const { mesh } of b.piezas) {
        if (!mesh.userData.senalado) continue;
        if (mesh.userData.modo !== "caro") { mesh.userData.modo = "caro"; mesh.material = matCaro; }
        mesh.visible = true;
      }
    }

    // Cámara: dolly de entrada + giro lento durante toda la secuencia.
    // En "sale caro" NO se toca: el modelo se corre solo, la vista es la misma.
    // Al salir el bloque del dolor sí se abre, acompañando el pase a la solución.
    // El encuadre de "sale caro" se interpola desde el del cómputo con `caro`:
    // la transición de una posición a la otra sale sola del mismo factor que
    // enciende el rojo, así nunca hay un salto.
    const gira = p * Math.PI * 0.30
      + (encuadreCaro.orbita * Math.PI) / 180 * caro;
    const d = lerp(1.30, 1.0, range(p, 0, 0.45))
      * lerp(1, 1.5, scrollState.salidaProblema)
      * lerp(1, encuadreCaro.zoom, caro);
    const px = VISTA.position.x * Math.cos(gira) - VISTA.position.z * Math.sin(gira);
    const pz = VISTA.position.x * Math.sin(gira) + VISTA.position.z * Math.cos(gira);
    camera.position.set(px * d, VISTA.position.y * d + encuadreCaro.altura * caro, pz * d);
    camera.lookAt(0, 0, 0);

    // El corrimiento del modelo se hace en PANTALLA, no en el eje X del mundo:
    // se traslada a lo largo del vector "derecha" de la cámara, así se va al
    // costado sin que cambie el ángulo desde el que se lo ve. Va DESPUÉS de
    // ubicar la cámara, que es de donde sale ese vector.
    // A esta distancia el ancho visible es ~2.2 unidades, así que el corrimiento
    // se mide en fracción del SEMIANCHO (~1.11): 0.62 lo lleva a poco más de
    // media pantalla a la derecha, que es lo que despeja las tarjetas.
    corr.set(0, 0, 0).sub(camera.position).normalize().cross(ARRIBA).normalize();
    g.position.copy(corr).multiplyScalar(caro * encuadreCaro.corrimiento);

    // Entrada del hero: en vez de mover el MODELO (lo que horneaba un offset en
    // las aristas y dibujaba una casa fantasma), se hace un travelling lateral
    // de la cámara. Cámara y punto de mira se corren lo mismo, así que el
    // ángulo no cambia: el modelo simplemente entra desde la derecha.
    const salir = (1 - scrollState.entradaHero) * 3.0;
    if (salir > 0.001) {
      const dx = -corr.x * salir;
      const dz = -corr.z * salir;
      camera.position.x += dx;
      camera.position.z += dz;
      camera.lookAt(dx, 0, dz);
    }

    // Luz: acompaña el viraje de fondo claro → oscuro.
    const hemi = g.getObjectByName("hemi") as THREE.HemisphereLight | undefined;
    if (hemi) hemi.intensity = lerp(0.85, 0.55, desarma);

    // Proyectar las anclas 3D a píxeles: los price tags son HTML y las siguen.
    if (caro > 0.02) {
      for (const k in b.anclas) {
        proy.copy(b.anclas[k]).add(g.position).project(camera);
        scrollState.tags[k] = {
          x: (proy.x * 0.5 + 0.5) * size.width,
          y: (-proy.y * 0.5 + 0.5) * size.height,
          v: proy.z < 1,
        };
      }
    }
  });

  return (
    <>
      <hemisphereLight name="hemi" intensity={0.85} color="#bcd3ff" groundColor="#cfd9ea" />
      <directionalLight position={[6, 10, 7]} intensity={2.4} />
      <group ref={groupRef}>
        <primitive object={built.raiz} />
      </group>
      <ContactShadows
        position={[0, built.minY - 0.02, 0]}
        opacity={0.35}
        scale={12}
        blur={2.6}
        far={4}
        color="#000000"
      />
    </>
  );
}
