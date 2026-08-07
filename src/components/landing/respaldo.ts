// Persistencia de las ediciones hechas con los editores.
// Además del guardado automático en localStorage, se puede bajar y volver a
// cargar un archivo .json: así el trabajo sobrevive a un borrado de caché, un
// cambio de navegador o una ventana de incógnito.

import { T, cargarTextosGuardados } from "./textos";
import { CLIPS_POR_MODULO, CLIP_CTA, ajustesModulos, ajustesCta, cargarVideosGuardados } from "./videos";
import { encuadreCaro, offsetTags } from "./scrollState";

const CLAVE_HIST = "landingHistorial";

export type Respaldo = {
  fecha: string;
  textos: typeof T;
  videos: { modulos: typeof CLIPS_POR_MODULO; cta: typeof CLIP_CTA; ajustes: typeof ajustesModulos; cta2: typeof ajustesCta };
  encuadre: { caro: typeof encuadreCaro; tags: typeof offsetTags };
};

export const armarRespaldo = (): Respaldo => ({
  fecha: new Date().toISOString(),
  textos: T,
  videos: { modulos: CLIPS_POR_MODULO, cta: CLIP_CTA, ajustes: ajustesModulos, cta2: ajustesCta },
  encuadre: { caro: encuadreCaro, tags: offsetTags },
});

/**
 * Vuelca un respaldo sobre el estado vivo, mutando los objetos en su lugar.
 * No se pueden reemplazar las referencias: los loops de rAF y los componentes
 * ya apuntan a ellas.
 */
export function aplicarRespaldo(d: Respaldo) {
  if (d.textos) fusionarProfundo(T as unknown as Nodo, d.textos as unknown as Nodo);
  if (d.videos) {
    d.videos.modulos?.forEach((lista, i) => {
      if (CLIPS_POR_MODULO[i]) {
        CLIPS_POR_MODULO[i].length = 0;
        CLIPS_POR_MODULO[i].push(...lista.map((c) => ({ ...c })));
      }
    });
    if (d.videos.cta) {
      for (const k of Object.keys(CLIP_CTA)) delete (CLIP_CTA as unknown as Nodo)[k];
      Object.assign(CLIP_CTA, d.videos.cta);
    }
    d.videos.ajustes?.forEach((a, i) => { if (ajustesModulos[i]) Object.assign(ajustesModulos[i], a); });
    if (d.videos.cta2) Object.assign(ajustesCta, d.videos.cta2);
  }
  if (d.encuadre) {
    if (d.encuadre.caro) Object.assign(encuadreCaro, d.encuadre.caro);
    if (d.encuadre.tags) for (const k in d.encuadre.tags) Object.assign(offsetTags[k] ?? {}, d.encuadre.tags[k]);
  }
  try {
    localStorage.setItem("textosLanding", JSON.stringify(T));
    localStorage.setItem("videosLanding", JSON.stringify({
      modulos: CLIPS_POR_MODULO, cta: CLIP_CTA, ajustes: ajustesModulos, cta2: ajustesCta,
    }));
  } catch { /* bloqueado */ }
  window.dispatchEvent(new Event("textos-cambiaron"));
  window.dispatchEvent(new Event("videos-cambiaron"));
}

type Nodo = Record<string, unknown>;

/** Merge in-place, respetando arreglos de objetos. */
function fusionarProfundo(destino: Nodo, origen: Nodo) {
  for (const k in origen) {
    const v = origen[k];
    if (Array.isArray(v) && Array.isArray(destino[k])) {
      const d = destino[k] as unknown[];
      v.forEach((item, i) => {
        if (item && typeof item === "object" && d[i] && typeof d[i] === "object") {
          fusionarProfundo(d[i] as Nodo, item as Nodo);
        } else d[i] = item;
      });
    } else if (v && typeof v === "object" && destino[k] && typeof destino[k] === "object") {
      fusionarProfundo(destino[k] as Nodo, v as Nodo);
    } else destino[k] = v;
  }
}

/** Baja el estado completo como archivo. */
export function descargarRespaldo() {
  const blob = new Blob([JSON.stringify(armarRespaldo(), null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `landing-construia-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Restaura desde un archivo elegido por el usuario. */
export function restaurarRespaldo(archivo: File): Promise<void> {
  return archivo.text().then((txt) => {
    const d = JSON.parse(txt) as Partial<Respaldo>;
    if (d.textos) localStorage.setItem("textosLanding", JSON.stringify(d.textos));
    if (d.videos) localStorage.setItem("videosLanding", JSON.stringify(d.videos));
    if (d.encuadre) {
      localStorage.setItem("calibrarCaro",
        JSON.stringify({ enc: d.encuadre.caro, off: d.encuadre.tags }));
    }
    location.reload();
  });
}

/**
 * Copia de seguridad rotativa en localStorage: las últimas 10 versiones. Si una
 * edición sale mal o algo pisa el estado, se puede volver a una anterior.
 */
export function guardarEnHistorial() {
  try {
    const prev = JSON.parse(localStorage.getItem(CLAVE_HIST) ?? "[]") as Respaldo[];
    const hist = [armarRespaldo(), ...prev].slice(0, 10);
    localStorage.setItem(CLAVE_HIST, JSON.stringify(hist));
  } catch { /* localStorage lleno o bloqueado: el guardado normal ya ocurrió */ }
}

export function leerHistorial(): Respaldo[] {
  try { return JSON.parse(localStorage.getItem(CLAVE_HIST) ?? "[]"); } catch { return []; }
}

/**
 * Trae el contenido publicado en el servidor y lo aplica. Es lo que hace que
 * lo editado se vea en cualquier navegador, no solo en el que editó.
 */
export async function cargarDelServidor(): Promise<boolean> {
  try {
    const r = await fetch("/api/contenido", { cache: "no-store" });
    const d = await r.json();
    if (!d?.contenido) return false;
    aplicarRespaldo(d.contenido as Respaldo);
    return true;
  } catch { return false; }
}

/** Publica el estado actual para que lo vean todos. */
export async function publicar(clave: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const r = await fetch("/api/contenido", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clave, contenido: armarRespaldo() }),
    });
    const d = await r.json();
    return d.ok ? { ok: true } : { ok: false, error: d.error ?? "No se pudo publicar" };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Aplica todo lo guardado. Se llama una sola vez, al montar la landing. */
export function cargarTodo() {
  cargarTextosGuardados();
  cargarVideosGuardados();
  try {
    const g = localStorage.getItem("calibrarCaro");
    if (g) {
      const { enc, off } = JSON.parse(g);
      if (enc) Object.assign(encuadreCaro, enc);
      if (off) for (const k in off) Object.assign(offsetTags[k] ?? {}, off[k]);
    }
  } catch { /* idem */ }
}
