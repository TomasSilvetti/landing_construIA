"use client";

import { createElement, useRef, useState, type CSSProperties } from "react";
import { useEdicion } from "./edicion";
import { leerT, escribirT } from "./textos";

/**
 * Texto editable en el lugar: doble clic para escribir, Escape o clic afuera
 * para salir. Con la edición apagada es un elemento común, sin costo.
 *
 * Usa contentEditable y avisa el valor final al soltar el foco, no en cada
 * tecla: si se reescribiera el contenido mientras se tipea, el cursor saltaría
 * al principio en cada letra.
 */
export default function TextoEditable({
  valor,
  onCambio,
  as: Tag = "span",
  className,
  style,
  multilinea = false,
}: {
  valor: string;
  onCambio: (v: string) => void;
  as?: "span" | "h2" | "h3" | "p" | "li" | "div";
  className?: string;
  style?: CSSProperties;
  multilinea?: boolean;
}) {
  const activa = useEdicion();
  const [editando, setEditando] = useState(false);
  const ref = useRef<HTMLElement>(null);

  if (!activa) return createElement(Tag, { className, style }, valor);

  const cerrar = () => {
    setEditando(false);
    const nuevo = (ref.current?.innerText ?? "").replace(/\n+$/, "");
    if (nuevo !== valor) onCambio(nuevo);
  };

  return createElement(Tag, {
    ref,
    className,
    contentEditable: editando,
    suppressContentEditableWarning: true,
    onDoubleClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      setEditando(true);
      // El foco va después del repintado, o el navegador lo ignora.
      requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        el.focus();
        const r = document.createRange();
        r.selectNodeContents(el);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(r);
      });
    },
    onBlur: cerrar,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); cerrar(); }
      if (e.key === "Enter" && !multilinea) { e.preventDefault(); cerrar(); }
    },
    style: {
      ...style,
      outline: editando ? "2px solid var(--accent)" : "1px dashed rgba(120,160,255,.45)",
      outlineOffset: 3,
      borderRadius: 4,
      cursor: editando ? "text" : "pointer",
      pointerEvents: "auto",
    } as CSSProperties,
    title: editando ? "Escape o clic afuera para salir" : "Doble clic para editar",
  }, valor);
}

/** Atajo para editar un texto de `T` por su ruta. */
export function TextoT({
  ruta, ...props
}: { ruta: string[] } & Omit<Parameters<typeof TextoEditable>[0], "valor" | "onCambio">) {
  return (
    <TextoEditable
      valor={leerT(ruta)}
      onCambio={(v) => escribirT(ruta, v)}
      {...props}
    />
  );
}
