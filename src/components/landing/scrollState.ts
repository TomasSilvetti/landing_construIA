// Estado de scroll compartido como singleton de módulo.
// El <Canvas> de R3F vive en otro reconciler, así que en lugar de plumbing de
// context cruzando esa frontera, ambos lados leen/escriben este objeto mutable.
// El DOM (Lenis) escribe `progress`; el loop de R3F lo lee en useFrame.

export const scrollState = {
  /** Progreso global de la página, 0 (arriba) → 1 (abajo). */
  progress: 0,
  /** Cuánto se esconde la escena 3D: 0 = visible, 1 = oculta.
   *  Lo escribe el riel de módulos; lo lee ScrollScene. */
  ocultar3D: 0,
  /** Progreso 0→1 del riel de cómputo (construido → trazos → pintado).
   *  Lo escribe SecuenciaComputo; lo lee BuildingExperience. */
  computo: 0,
  /** Cuánto se esconde el 3D por acercarse a la sección de la solución.
   *  Se combina con `ocultar3D` tomando el mayor de los dos. */
  ocultarSolucion: 0,
  /** Presencia 0→1 de la sección "sale caro": corre el modelo a la derecha,
   *  enciende en rojo los elementos señalados y saca los price tags. */
  saleCaro: 0,
  /** Salida 0→1 del bloque del dolor: aleja la cámara y abre el fondo claro
   *  para que entre la solución. */
  salidaProblema: 0,
  /** Posición en pantalla (px) de cada elemento señalado, proyectada desde el
   *  3D cada frame. `v` = false cuando queda detrás de la cámara. */
  tags: {} as Record<string, { x: number; y: number; v: boolean }>,
  /** Entrada del modelo en el hero: 0 = fuera de cuadro, 1 = en su sitio.
   *  Lo escribe HeroFade con el primer tramo de scroll. */
  entradaHero: 0,
};

/**
 * Encuadre de la sección "sale caro" y posición de cada price tag. Es un objeto
 * mutable (no estado de React) porque lo lee el loop de rAF en cada frame.
 * Los valores se calibran con la herramienta y después se pegan acá.
 */
export const encuadreCaro = {
  /** Giro extra de la cámara, en grados, respecto del encuadre del cómputo. */
  orbita: -53,
  /** Altura extra de la cámara. */
  altura: -0.12,
  /** Alejamiento respecto de la distancia base. */
  zoom: 1.08,
  /** Corrimiento del modelo sobre el eje horizontal de PANTALLA. */
  corrimiento: 0.6,
};

/** Desplazamiento en píxeles de cada tag respecto de su ancla en el modelo. */
export const offsetTags: Record<string, { dx: number; dy: number }> = {
  ventana: { dx: 0, dy: -46 },
  techo: { dx: -111, dy: 42 },
  muebles: { dx: -2, dy: 195 },
};

/** Colores de los rubros: los comparten el 3D y el listado del cómputo. */
export const RUBROS: Record<string, { c: string; lab: string; u: string; cant: string; k: string[] }> = {
  muro:     { c:"#5b8cff", lab:"Muros",          u:"m²", cant:"1.243", k:["ifcwall","wall","muro"] },
  losa:     { c:"#7ee3c6", lab:"Losas y pisos",  u:"m²", cant:"612",   k:["ifcslab","slab","floor","piso"] },
  cubierta: { c:"#ff6b6b", lab:"Cubiertas",      u:"m²", cant:"318",   k:["roof","dach","cubierta"] },
  viga:     { c:"#ffb547", lab:"Vigas",          u:"ml", cant:"487",   k:["ifcbeam","beam","viga"] },
  columna:  { c:"#c08cff", lab:"Columnas",       u:"u",  cant:"28",    k:["ifccolumn","column","columna"] },
  abertura: { c:"#ff9ecd", lab:"Carpinterías",   u:"u",  cant:"11",    k:["ifcwindow","ifcdoor","window","door"] },
  escalera: { c:"#8affc1", lab:"Escaleras",      u:"u",  cant:"11",    k:["ifcstair","stair"] },
  baranda:  { c:"#ffd166", lab:"Barandas",       u:"ml", cant:"96",    k:["ifcrailing","railing"] },
  revest:   { c:"#b0e57c", lab:"Revestimientos", u:"m²", cant:"204",   k:["ifccovering","covering"] },
  instal:   { c:"#6ee7f5", lab:"Instalaciones",  u:"u",  cant:"38",    k:["ifcflow"] },
};
export const GRIS_OTROS = "#39435a";
const MOBILIARIO = ["ifcfurnishing", "furnishing"];

/** Rubro de una malla según su nombre IFC. "__mueble" = no se computa. */
export function rubroDe(nombre = ""): string | null {
  const s = nombre.toLowerCase();
  if (MOBILIARIO.some((k) => s.includes(k))) return "__mueble";
  for (const [r, { k }] of Object.entries(RUBROS)) if (k.some((x) => s.includes(x))) return r;
  return null;
}

/** Interpolación lineal. */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Clampa v al rango [min, max]. */
export const clamp = (v: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, v));

/** Mapea v de [a, b] a [0, 1] y clampa. */
export const range = (v: number, a: number, b: number) =>
  clamp((v - a) / (b - a));

/** smoothstep (ease in-out) sobre [a, b]. */
export const smoothstep = (v: number, a: number, b: number) => {
  const t = range(v, a, b);
  return t * t * (3 - 2 * t);
};
