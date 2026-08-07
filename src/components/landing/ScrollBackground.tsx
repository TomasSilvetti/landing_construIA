"use client";

/**
 * Fondo fijo oscuro detrás del Canvas (estética premium tipo Awwwards): el
 * edificio "flota" sobre un fondo profundo con un sutil halo de acento. Se
 * mantiene oscuro en todo el scroll para que el texto sea siempre legible.
 */
export default function ScrollBackground() {
  return (
    <div className="fixed inset-0 -z-10" aria-hidden>
      {/* El color base lo maneja el tema (claro → oscuro) desde SecuenciaComputo;
          acá solo queda una veladura que da profundidad sin fijar el tono. */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(120% 100% at 70% 0%, rgba(13,23,48,.35) 0%, transparent 60%)" }}
      />
      <div
        className="absolute right-[8%] top-[30%] h-[55vh] w-[55vh] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 70%)" }}
      />
    </div>
  );
}
