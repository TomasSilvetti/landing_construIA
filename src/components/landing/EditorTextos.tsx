"use client";

import { useEffect, useState } from "react";
import { useEdicion } from "./edicion";
import { T, cargarTextosGuardados } from "./textos";

/**
 * Editor de todos los copys de la landing. Recorre el objeto T y arma un campo
 * por cada string, agrupado por sección. Guarda en localStorage y "Fijar"
 * copia el archivo textos.ts completo para pegar.
 *
 * Temporal: cuando el copy esté cerrado se borra este componente y su montaje
 * en LandingClient.
 */

type Nodo = Record<string, unknown>;

/** Todas las rutas a strings dentro de T, en orden. */
function rutas(o: unknown, prefijo: string[] = []): string[][] {
  if (typeof o === "string") return [prefijo];
  if (Array.isArray(o)) return o.flatMap((v, i) => rutas(v, [...prefijo, String(i)]));
  if (o && typeof o === "object") {
    return Object.entries(o as Nodo).flatMap(([k, v]) => rutas(v, [...prefijo, k]));
  }
  return [];
}

const leer = (ruta: string[]): string =>
  ruta.reduce<unknown>((acc, k) => (acc as Nodo)?.[k], T) as string;

const escribir = (ruta: string[], valor: string) => {
  const ultimo = ruta[ruta.length - 1];
  const padre = ruta.slice(0, -1).reduce<unknown>((acc, k) => (acc as Nodo)?.[k], T) as Nodo;
  if (padre) padre[ultimo] = valor;
};

const SECCIONES: Record<string, string> = {
  nav: "Navbar", hero: "Hero", pasos: "Pasos del cómputo",
  computo: "Tarjeta de cómputo", problema: "Sale caro",
  solucion: "Ordena el caos", modulos: "Módulos", ctaFinal: "CTA final", demo: "Formulario de demo",
};

export default function EditorTextos() {
  const visible = useEdicion();
  const [abierto, setAbierto] = useState(false);
  const [seccion, setSeccion] = useState("hero");
  const [copiado, setCopiado] = useState(false);
  const [, redibujar] = useState(0);

  useEffect(() => {
    cargarTextosGuardados();
    redibujar((n) => n + 1);
  }, []);

  if (!visible) return null;

  const guardar = () => {
    try { localStorage.setItem("textosLanding", JSON.stringify(T)); } catch { /* bloqueado */ }
    redibujar((n) => n + 1);
    // Los textos se leen en render: hace falta forzar el repintado de la página.
    window.dispatchEvent(new Event("textos-cambiaron"));
  };

  const fijar = () => {
    const txt = JSON.stringify(T, null, 2);
    navigator.clipboard.writeText(txt);
    console.log("=== Textos actuales (pegar en textos.ts) ===\n" + txt);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  };

  const delSeccion = rutas((T as unknown as Nodo)[seccion]).map((r) => [seccion, ...r]);

  if (!abierto) {
    return (
      <button
        onClick={() => setAbierto(true)}
        className="fixed bottom-3 left-3 z-[70] rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-white backdrop-blur-md"
        style={{ background: "rgba(10,15,28,.94)" }}
      >
        ✎ Editar textos
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-3 left-3 z-[70] flex max-h-[80vh] w-[330px] flex-col rounded-xl border border-[var(--border)] text-xs backdrop-blur-md"
      style={{ background: "rgba(10,15,28,.97)" }}
    >
      <div className="flex items-center justify-between border-b border-white/10 p-3">
        <span className="font-bold text-white">Editar textos</span>
        <button onClick={() => setAbierto(false)} className="px-1 text-[#8a97b0] hover:text-white">✕</button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-white/10 p-2">
        {Object.entries(SECCIONES).map(([k, lab]) => (
          <button
            key={k}
            onClick={() => setSeccion(k)}
            className="rounded-md px-2 py-1 text-[10.5px] transition-colors"
            style={{
              background: seccion === k ? "var(--accent)" : "rgba(255,255,255,.06)",
              color: seccion === k ? "#fff" : "#8a97b0",
            }}
          >
            {lab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {delSeccion.map((ruta) => {
          const valor = leer(ruta);
          const etiqueta = ruta.slice(1).join(" › ");
          const largo = valor.length > 60;
          return (
            <label key={ruta.join(".")} className="mb-2.5 block">
              <span className="mb-1 block text-[10px] text-[#8a97b0]">{etiqueta}</span>
              {largo ? (
                <textarea
                  value={valor}
                  rows={3}
                  onChange={(e) => { escribir(ruta, e.target.value); guardar(); }}
                  className="w-full resize-y rounded-md border border-white/10 bg-black/40 p-2 text-[11.5px] leading-snug text-white outline-none focus:border-[var(--accent)]"
                />
              ) : (
                <input
                  value={valor}
                  onChange={(e) => { escribir(ruta, e.target.value); guardar(); }}
                  className="w-full rounded-md border border-white/10 bg-black/40 px-2 py-1.5 text-[11.5px] text-white outline-none focus:border-[var(--accent)]"
                />
              )}
            </label>
          );
        })}
      </div>

      <div className="flex gap-2 border-t border-white/10 p-2">
        <button
          onClick={() => {
            try { localStorage.removeItem("textosLanding"); } catch { /* bloqueado */ }
            location.reload();
          }}
          className="rounded-lg border border-white/10 px-3 py-2 text-[#8a97b0] hover:text-white"
        >
          ↺
        </button>
        <button
          onClick={fijar}
          className="flex-1 rounded-lg py-2 font-semibold text-[#06122e]"
          style={{ background: copiado ? "#7ee3c6" : "#ffd166" }}
        >
          {copiado ? "✓ Copiado al portapapeles" : "📌 Fijar y copiar textos"}
        </button>
      </div>
    </div>
  );
}
