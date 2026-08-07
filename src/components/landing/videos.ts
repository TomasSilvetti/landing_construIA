// Catálogo de clips y su asignación a cada módulo.
// El editor (EditorVideos) reasigna y recorta en vivo; cuando quede cerrado se
// pegan acá los valores finales y se borra el editor.

export type Clip = {
  /** Archivo en /public/videos, sin extensión. */
  src: string;
  /** Segundo donde arranca el loop. */
  inicio: number;
  /** Duración del loop, en segundos. 0 = hasta el final. */
  duracion: number;
  /** Título propio del clip. Si falta, se usa el nombre del módulo. */
  titulo?: string;
  /** Bajada propia del clip. Si falta, se usa el texto del módulo. */
  texto?: string;
  /** Viñetas propias del clip. Si falta, se usan las del módulo. */
  bullets?: string[];
  /** Forma de la card. Si falta, se deduce del archivo (ver VERTICALES). */
  formato?: "mobil" | "desktop";
  /** Recorte: qué parte del video entra en la card. Fracciones 0→1 sobre el
   *  video original. Su proporción coincide con la de la card, así no deforma. */
  crop?: { x: number; y: number; w: number; h: number };
};

/**
 * Estilo del video para que el rectángulo de recorte llene la card.
 * Se agranda el video a 1/w × 1/h del contenedor y se lo corre para que la
 * esquina del recorte quede en el origen.
 */
export function estiloCrop(c?: Clip): React.CSSProperties {
  const r = c?.crop;
  if (!r || r.w <= 0 || r.h <= 0) {
    return { width: "100%", height: "100%", objectFit: "cover" };
  }
  return {
    position: "absolute",
    width: `${100 / r.w}%`,
    height: `${100 / r.h}%`,
    left: `${(-r.x / r.w) * 100}%`,
    top: `${(-r.y / r.h) * 100}%`,
    objectFit: "fill",
    maxWidth: "none",
  };
}

/** Clips grabados en vertical: la card los muestra en formato teléfono. */
export const VERTICALES = new Set([
  "compras-autocompletar", "obra-avance-dia", "obra-presentismo", "stock-recepcion",
]);

export const esMobil = (c?: Clip) =>
  c ? (c.formato ? c.formato === "mobil" : VERTICALES.has(c.src)) : false;

/** Proporción ancho/alto de cada forma de card. */
export const RELACION = { desktop: 16 / 9, mobil: 9 / 19.5 };

/** Todos los clips disponibles, para el selector del editor. */
export const BIBLIOTECA: { src: string; nombre: string }[] = [
  { src: "lab-fundaciones", nombre: "Lab 3D · Fundaciones" },
  { src: "lab-muros", nombre: "Lab 3D · Muros" },
  { src: "lab-carpinterias", nombre: "Lab 3D · Carpinterías" },
  { src: "lab-terminaciones", nombre: "Lab 3D · Terminaciones int." },
  { src: "lab-locales", nombre: "Lab 3D · Detección de locales" },
  { src: "computo-terminaciones-ext", nombre: "Cómputo · Terminaciones ext." },
  { src: "computo-sanitarias", nombre: "Cómputo · Sanitarias" },
  { src: "computo-electricas", nombre: "Cómputo · Eléctricas" },
  { src: "computo-listado-sanitarios", nombre: "Cómputo · Listado sanitarios" },
  { src: "compras-whatsapp", nombre: "Compras · Presupuesto WhatsApp" },
  { src: "compras-comparador", nombre: "Compras · Comparador de precios" },
  { src: "compras-orden", nombre: "Compras · Orden de compra" },
  { src: "compras-pendientes", nombre: "Compras · Material pendiente" },
  { src: "compras-autocompletar", nombre: "Compras · Autocompletar pedido" },
  { src: "plan-trabajo", nombre: "Plan · Trabajo temporal" },
  { src: "plan-calendario", nombre: "Plan · Calendario de novedades" },
  { src: "obra-avance", nombre: "Obra · Avance del jefe" },
  { src: "obra-avance-dia", nombre: "Obra · Avance del día" },
  { src: "obra-presentismo", nombre: "Obra · Presentismo" },
  { src: "stock-recepcion", nombre: "Stock · Recepción de materiales" },
  { src: "tesoreria", nombre: "Tesorería" },
  { src: "finanzas-cashflow", nombre: "Finanzas · Cash flow" },
  { src: "finanzas-comparacion", nombre: "Finanzas · Proyectado vs real" },
  { src: "indices", nombre: "Índices CAC/UOCRA" },
  { src: "conta-factura-ia", nombre: "Contabilidad · Factura con IA" },
  { src: "conta-factura-chat", nombre: "Contabilidad · Factura por chat" },
  { src: "chat-navegacion", nombre: "Chat IA · Navegación asistida" },
];

/** Encuadre de un módulo del riel. Cada módulo tiene el suyo: la card de uno
 *  no tiene por qué caer donde la del siguiente. Los campos `…Mobil` mandan
 *  cuando el clip activo de ese módulo es vertical. */
export type AjusteModulo = {
  ancho: number; offsetX: number; offsetY: number;
  anchoTexto: number; textoX: number; textoY: number; escalaTexto: number;
  anchoMobil: number; offsetXMobil: number; offsetYMobil: number;
  anchoTextoMobil: number; textoXMobil: number; textoYMobil: number; escalaTextoMobil: number;
};

const BASE: AjusteModulo = {
  ancho: 58, offsetX: 0, offsetY: 0,
  anchoTexto: 29, textoX: 0, textoY: 0, escalaTexto: 1,
  anchoMobil: 17, offsetXMobil: 0, offsetYMobil: 0,
  anchoTextoMobil: 34, textoXMobil: 0, textoYMobil: 0, escalaTextoMobil: 1,
};

export const ajustesModulos: AjusteModulo[] =
  Array.from({ length: 8 }, () => ({ ...BASE }));

const BASE_CTA = {
  /** Ancho del video, en % de su columna. */
  anchoVideo: 100,
  videoX: 0,
  videoY: 0,
  /** Ancho del texto, en % de su columna. */
  anchoTexto: 100,
  textoX: 0,
  textoY: 0,
  escalaTexto: 1,
};

/** Encuadre del bloque final: el video del lab y el pedido de demo. */
export const ajustesCta = { ...BASE_CTA };

/** Las columnas cambian cada DOS módulos: D D · I I · D D · I I */
const ladoDe = (i: number) => (Math.floor(i / 2) % 2 === 0 ? 1 : -1);

/**
 * Deja todos los módulos de cada columna con el mismo encuadre. Sirve para
 * emparejar los que quedaron corridos de cuando se editaban de a uno: por cada
 * campo se toma el valor que MÁS se repite en esa columna, que es el que dejó
 * el último arrastre en grupo; los sueltos son los que difieren.
 */
export function alinearColumnas() {
  const campos = Object.keys(BASE) as (keyof AjusteModulo)[];
  for (const lado of [1, -1]) {
    const grupo = ajustesModulos.map((_, i) => i).filter((i) => ladoDe(i) === lado);
    if (grupo.length < 2) continue;
    for (const k of campos) {
      const cuenta = new Map<number, number>();
      for (const i of grupo) {
        const v = ajustesModulos[i][k];
        cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
      }
      let mejor = ajustesModulos[grupo[0]][k];
      let max = 0;
      for (const [v, n] of cuenta) if (n > max) { max = n; mejor = v; }
      for (const i of grupo) ajustesModulos[i][k] = mejor;
    }
  }
}

/** Vuelve todo el encuadre a los valores de fábrica. */
export function reiniciarAjustes() {
  ajustesModulos.forEach((a) => Object.assign(a, BASE));
  Object.assign(ajustesCta, BASE_CTA);
}

const c = (src: string, inicio = 0, duracion = 0): Clip => ({ src, inicio, duracion });

/** Clips de cada módulo, en orden. El primero es el que se ve por defecto. */
export const CLIPS_POR_MODULO: Clip[][] = [
  /* 01 Director de cómputo   */ [c("lab-muros"), c("lab-fundaciones"), c("lab-locales"), c("lab-carpinterias"), c("lab-terminaciones")],
  /* 02 Presupuesto y compras */ [c("compras-whatsapp"), c("compras-comparador"), c("compras-orden"), c("compras-pendientes")],
  /* 03 Plan de trabajo       */ [c("plan-trabajo"), c("plan-calendario")],
  /* 04 Stock                 */ [c("stock-recepcion"), c("compras-autocompletar")],
  /* 05 Tesorería             */ [c("tesoreria")],
  /* 06 Finanzas              */ [c("finanzas-cashflow"), c("finanzas-comparacion")],
  /* 07 Contabilidad          */ [c("conta-factura-ia"), c("conta-factura-chat")],
  /* 08 Reportes e índices    */ [c("indices")],
];

/** Video del CTA final: el lab computando. */
export const CLIP_CTA: Clip = c("lab-muros");

export const rutaVideo = (src: string) => `/videos/${src}.mp4`;

/** Aplica lo guardado por el editor sobre los valores por defecto. */
export function cargarVideosGuardados() {
  try {
    const g = localStorage.getItem("videosLanding");
    if (!g) return;
    const d = JSON.parse(g) as {
      modulos?: Clip[][]; cta?: Clip;
      ajustes?: AjusteModulo[]; cta2?: Partial<typeof ajustesCta>;
    };
    if (Array.isArray(d.modulos)) {
      d.modulos.forEach((lista, i) => {
        if (Array.isArray(lista) && CLIPS_POR_MODULO[i]) {
          CLIPS_POR_MODULO[i].length = 0;
          CLIPS_POR_MODULO[i].push(...lista);
        }
      });
    }
    if (d.cta) Object.assign(CLIP_CTA, d.cta);
    if (Array.isArray(d.ajustes)) {
      d.ajustes.forEach((a, i) => { if (ajustesModulos[i]) Object.assign(ajustesModulos[i], a); });
    }
    if (d.cta2) Object.assign(ajustesCta, d.cta2);
  } catch { /* localStorage bloqueado o JSON viejo: se usan los del código */ }
}
