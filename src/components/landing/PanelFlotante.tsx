"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Ventana flotante que se mueve arrastrando su barra de título. Se usa como
 * respaldo de la manipulación directa: lo que no se puede hacer arrastrando o
 * escribiendo encima, se hace acá.
 */
export default function PanelFlotante({
  titulo,
  onCerrar,
  inicial,
  ancho = 300,
  children,
}: {
  titulo: string;
  onCerrar: () => void;
  /** Posición inicial en píxeles; si falta, cae arriba a la derecha. */
  inicial?: { x: number; y: number };
  ancho?: number;
  children: ReactNode;
}) {
  const [pos, setPos] = useState(inicial ?? { x: 0, y: 0 });
  const [arrastre, setArrastre] = useState(false);
  const listo = useRef(false);

  // Posición por defecto: pegada al borde derecho, debajo del navbar.
  useEffect(() => {
    if (listo.current) return;
    listo.current = true;
    if (!inicial) setPos({ x: window.innerWidth - ancho - 24, y: 96 });
  }, [inicial, ancho]);

  useEffect(() => {
    if (!arrastre) return;
    const mover = (e: PointerEvent) => {
      setPos((p) => ({
        // Nunca fuera de la pantalla: siempre queda agarrable.
        x: Math.max(8, Math.min(window.innerWidth - 60, p.x + e.movementX)),
        y: Math.max(8, Math.min(window.innerHeight - 40, p.y + e.movementY)),
      }));
    };
    const soltar = () => setArrastre(false);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
  }, [arrastre]);

  return (
    <div
      className="fixed z-[80] flex max-h-[78vh] flex-col rounded-xl border border-[var(--border)] text-xs shadow-2xl backdrop-blur-md"
      style={{ left: pos.x, top: pos.y, width: ancho, background: "rgba(10,15,28,.97)" }}
    >
      <div
        onPointerDown={() => setArrastre(true)}
        className="flex flex-none items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5"
        style={{ cursor: arrastre ? "grabbing" : "grab" }}
      >
        <span className="truncate font-bold text-white">{titulo}</span>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onCerrar}
          className="flex-none px-1 text-[#8a97b0] hover:text-white"
        >✕</button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">{children}</div>
    </div>
  );
}
