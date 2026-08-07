"use client";

/** Definición de los sliders de encuadre, compartida por los editores. */
export type Campo = { k: string; lab: string; min: number; max: number; step?: number; u: string };
export type Fila = Campo | { sep: string };

export const CAMPOS_MODULO: Fila[] = [
  { k: "ancho", lab: "Ancho de la card", min: 20, max: 82, u: "vw" },
  { k: "offsetX", lab: "Card · correr horizontal", min: -35, max: 35, u: "vw" },
  { k: "offsetY", lab: "Card · correr vertical", min: -35, max: 35, u: "vh" },
  { k: "anchoTexto", lab: "Ancho del texto", min: 14, max: 55, u: "vw" },
  { k: "textoX", lab: "Texto · correr horizontal", min: -35, max: 35, u: "vw" },
  { k: "textoY", lab: "Texto · correr vertical", min: -35, max: 35, u: "vh" },
  { k: "escalaTexto", lab: "Tamaño del texto", min: 0.6, max: 2, step: 0.05, u: "×" },
  { sep: "Cuando el video es vertical (la posición del texto es la misma)" },
  { k: "anchoMobil", lab: "📱 Ancho de la card", min: 8, max: 45, u: "vw" },
  { k: "offsetXMobil", lab: "📱 Card · correr horizontal", min: -35, max: 35, u: "vw" },
  { k: "offsetYMobil", lab: "📱 Card · correr vertical", min: -35, max: 35, u: "vh" },
  { k: "anchoTextoMobil", lab: "📱 Ancho del texto", min: 14, max: 60, u: "vw" },
  { k: "escalaTextoMobil", lab: "📱 Tamaño del texto", min: 0.6, max: 2, step: 0.05, u: "×" },
];

export const CAMPOS_CTA: Fila[] = [
  { k: "anchoVideo", lab: "Ancho del video", min: 40, max: 130, u: "%" },
  { k: "videoX", lab: "Video · correr horizontal", min: -40, max: 40, u: "%" },
  { k: "videoY", lab: "Video · correr vertical", min: -40, max: 40, u: "%" },
  { sep: "Texto del CTA" },
  { k: "anchoTexto", lab: "Ancho del texto", min: 40, max: 130, u: "%" },
  { k: "textoX", lab: "Texto · correr horizontal", min: -40, max: 40, u: "%" },
  { k: "textoY", lab: "Texto · correr vertical", min: -40, max: 40, u: "%" },
  { k: "escalaTexto", lab: "Tamaño del texto", min: 0.6, max: 2, step: 0.05, u: "×" },
];

/** Lista de sliders sobre un objeto mutable. */
export function Sliders({
  campos, destino, onCambio,
}: {
  campos: Fila[];
  destino: Record<string, number>;
  onCambio: () => void;
}) {
  return (
    <>
      {campos.map((c) => {
        if ("sep" in c) {
          return (
            <p key={c.sep} className="mb-1 mt-3 border-t border-white/10 pt-2 text-[9.5px] uppercase tracking-wider text-[#8a97b0]">
              {c.sep}
            </p>
          );
        }
        return (
          <label key={c.k} className="mb-1.5 block text-[#8a97b0]">
            <span className="flex justify-between">
              {c.lab}<b className="tabular-nums text-white">{destino[c.k]}{c.u}</b>
            </span>
            <input
              type="range" min={c.min} max={c.max} step={c.step ?? 1} value={destino[c.k]}
              onChange={(e) => { destino[c.k] = +e.target.value; onCambio(); }}
              className="mt-1 w-full"
            />
          </label>
        );
      })}
    </>
  );
}
