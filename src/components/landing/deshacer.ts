"use client";

import { armarRespaldo, aplicarRespaldo, type Respaldo } from "./respaldo";

/**
 * Deshacer / rehacer sobre el estado completo de la edición.
 *
 * Se guarda una foto entera (textos + videos + encuadres) en vez de un diario
 * de operaciones: el estado es chico y así cualquier cambio queda cubierto sin
 * tener que describir cada gesto por separado.
 *
 * Las fotos se toman con una pausa: un arrastre emite decenas de cambios por
 * segundo y cada uno no es un paso que uno quiera deshacer.
 */
const TOPE = 60;
const PAUSA = 500;

let pila: string[] = [];
let cursor = -1;
let reloj: number | null = null;
let aplicando = false;

const avisar = () => window.dispatchEvent(new Event("deshacer-cambio"));

/** Marca el punto de partida, antes de tocar nada. */
export function iniciarHistorial() {
  if (pila.length) return;
  pila = [JSON.stringify(armarRespaldo())];
  cursor = 0;
  avisar();
}

/** Registra el estado actual como un paso nuevo, tras la pausa. */
export function registrarCambio() {
  if (aplicando) return;
  if (reloj) window.clearTimeout(reloj);
  reloj = window.setTimeout(() => {
    const foto = JSON.stringify(armarRespaldo());
    if (foto === pila[cursor]) return;
    // Un cambio nuevo descarta lo que había para rehacer.
    pila = pila.slice(0, cursor + 1);
    pila.push(foto);
    if (pila.length > TOPE) pila.shift();
    cursor = pila.length - 1;
    avisar();
  }, PAUSA);
}

function saltar(a: number) {
  if (a < 0 || a >= pila.length) return;
  cursor = a;
  aplicando = true;
  try { aplicarRespaldo(JSON.parse(pila[cursor]) as Respaldo); }
  finally {
    // El flag se libera después del repintado, o los eventos que dispara
    // aplicarRespaldo registrarían el salto como un cambio más.
    setTimeout(() => { aplicando = false; }, 50);
  }
  avisar();
}

export const deshacer = () => saltar(cursor - 1);
export const rehacer = () => saltar(cursor + 1);
export const sePuedeDeshacer = () => cursor > 0;
export const sePuedeRehacer = () => cursor < pila.length - 1;
