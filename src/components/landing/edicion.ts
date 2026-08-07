"use client";

import { useEffect, useState } from "react";

/**
 * Interruptor global del modo edición. Se enciende desde /editor y queda
 * guardado en el navegador; la landing lo lee para mostrar (o no) las
 * herramientas y habilitar la manipulación directa.
 *
 * La contraseña se valida en el servidor (`/api/editor/auth`) contra una
 * variable de entorno: nunca viaja al navegador. Lo que sí queda guardado acá
 * es la clave escrita, porque hace falta para firmar cada publicación.
 */
const CLAVE = "edicionLanding";
const CLAVE_PASS = "edicionClave";

/** Verifica la contraseña contra el servidor. */
export async function verificarClave(clave: string): Promise<boolean> {
  try {
    const r = await fetch("/api/editor/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clave }),
    });
    const d = await r.json();
    if (d.ok) { try { sessionStorage.setItem(CLAVE_PASS, clave); } catch { /* bloqueado */ } }
    return !!d.ok;
  } catch { return false; }
}

/** La clave de esta sesión, para firmar la publicación. */
export const claveGuardada = () => {
  try { return sessionStorage.getItem(CLAVE_PASS) ?? ""; } catch { return ""; }
};

export const edicion = { activa: false, previa: false };

export function leerEdicion(): boolean {
  try { return localStorage.getItem(CLAVE) === "1"; } catch { return false; }
}

export function setEdicion(v: boolean) {
  edicion.activa = v;
  try { localStorage.setItem(CLAVE, v ? "1" : "0"); } catch { /* bloqueado */ }
  window.dispatchEvent(new Event("edicion-cambio"));
}

/** Vista previa: la edición sigue encendida, pero se ocultan las guías
 *  (bordes punteados, cursores) para ver la landing como la ve un visitante. */
export function setPrevia(v: boolean) {
  edicion.previa = v;
  window.dispatchEvent(new Event("edicion-cambio"));
}

/** Suscribe un componente al interruptor. Devuelve false en vista previa. */
export function useEdicion(): boolean {
  const [activa, setActiva] = useState(false);
  useEffect(() => {
    const leer = () => { edicion.activa = leerEdicion(); setActiva(edicion.activa && !edicion.previa); };
    leer();
    window.addEventListener("edicion-cambio", leer);
    window.addEventListener("storage", leer);   // cambio desde otra pestaña
    return () => {
      window.removeEventListener("edicion-cambio", leer);
      window.removeEventListener("storage", leer);
    };
  }, []);
  return activa;
}

/** Igual que useEdicion pero ignora la vista previa: para el panel de control,
 *  que tiene que seguir visible mientras se mira el resultado. */
export function useEdicionCruda(): boolean {
  const [activa, setActiva] = useState(false);
  useEffect(() => {
    const leer = () => { edicion.activa = leerEdicion(); setActiva(edicion.activa); };
    leer();
    window.addEventListener("edicion-cambio", leer);
    window.addEventListener("storage", leer);
    return () => {
      window.removeEventListener("edicion-cambio", leer);
      window.removeEventListener("storage", leer);
    };
  }, []);
  return activa;
}
