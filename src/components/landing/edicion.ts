"use client";

import { useEffect, useState } from "react";

/**
 * Interruptor global del modo edición. Se enciende desde /editor y queda
 * guardado en el navegador; la landing lo lee para mostrar (o no) las
 * herramientas y habilitar la manipulación directa.
 *
 * OJO: esto NO es seguridad. La contraseña vive en el bundle del cliente y
 * cualquiera que mire el código la ve. Es una traba para que la landing
 * publicada no muestre las herramientas por accidente, nada más.
 */
const CLAVE = "edicionLanding";
export const CONTRASENA = "construia";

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
