"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { esquemaDemo, type DatosDemo } from "@/lib/demo";
import { T } from "./textos";
import { TextoT } from "./TextoEditable";

/**
 * Formulario para agendar una demo. Se abre desde cualquier botón "Pedir demo"
 * escuchando el evento `abrir-demo`.
 */
export default function ModalDemo() {
  const [abierto, setAbierto] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  const {
    register, handleSubmit, reset, formState: { errors, isSubmitting },
  } = useForm<DatosDemo>({ resolver: zodResolver(esquemaDemo) });

  useEffect(() => {
    const abrir = () => { setAbierto(true); setEnviado(false); setFallo(null); };
    window.addEventListener("abrir-demo", abrir);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("abrir-demo", abrir);
      window.removeEventListener("keydown", esc);
    };
  }, []);

  // Con el modal abierto la página no debe scrollear por detrás.
  useEffect(() => {
    document.body.style.overflow = abierto ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [abierto]);

  if (!abierto) return null;

  const enviar = async (datos: DatosDemo) => {
    setFallo(null);
    try {
      const r = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      if (!r.ok) throw new Error("No se pudo enviar");
      setEnviado(true);
      reset();
    } catch {
      setFallo(T.demo.error);
    }
  };

  const campo =
    "mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-[15px] " +
    "text-[#e9edf6] outline-none transition-colors focus:border-[var(--accent)]";
  const rotulo = "block text-sm text-[#8a97b0]";
  const error = "mt-1 block text-xs text-[#ff8a8a]";

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      onClick={() => setAbierto(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[min(94vw,470px)] rounded-2xl border border-white/12 p-6 shadow-2xl"
        style={{ background: "#0b1322" }}
      >
        {enviado ? (
          <div className="py-4 text-center">
            <span className="material-symbols-outlined text-[44px]" style={{ color: "#7ee3c6" }}>
              check_circle
            </span>
            <TextoT as="h2" ruta={["demo","okTitulo"]} className="mt-3 font-display text-2xl text-white" />
<TextoT as="p" multilinea ruta={["demo","okTexto"]} className="mt-2 text-sm text-[#8a97b0]" />
            <button
              onClick={() => setAbierto(false)}
              className="mt-6 w-full rounded-xl bg-white/10 py-2.5 font-semibold text-white hover:bg-white/15"
            >
              <TextoT ruta={["demo","okBoton"]} />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <TextoT as="h2" ruta={["demo","titulo"]} className="font-display text-2xl text-white" />
<TextoT as="p" multilinea ruta={["demo","bajada"]} className="mt-1 text-sm text-[#8a97b0]" />
              </div>
              <button
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
                className="-mt-1 text-xl text-[#8a97b0] hover:text-white"
              >✕</button>
            </div>

            <form onSubmit={handleSubmit(enviar)} className="mt-5 space-y-3.5" noValidate>
              <label className={rotulo}>
                <TextoT ruta={["demo","lblEmpresa"]} />
                <input {...register("empresa")} className={campo} autoFocus />
                {errors.empresa && <span className={error}>{errors.empresa.message}</span>}
              </label>

              <label className={rotulo}>
                <TextoT ruta={["demo","lblContacto"]} />
                <input {...register("contacto")} className={campo} />
                {errors.contacto && <span className={error}>{errors.contacto.message}</span>}
              </label>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className={rotulo}>
                  <TextoT ruta={["demo","lblTelefono"]} />
                  <input {...register("telefono")} inputMode="tel" className={campo} placeholder="11 2345 6789" />
                  {errors.telefono && <span className={error}>{errors.telefono.message}</span>}
                </label>
                <label className={rotulo}>
                  <TextoT ruta={["demo","lblEmail"]} />
                  <input {...register("email")} inputMode="email" className={campo} placeholder="vos@empresa.com" />
                  {errors.email && <span className={error}>{errors.email.message}</span>}
                </label>
              </div>

              <label className={rotulo}>
                <TextoT ruta={["demo","lblMensaje"]} /> <span className="opacity-60">(opcional)</span>
                <textarea {...register("mensaje")} rows={3} className={`${campo} resize-y`} />
                {errors.mensaje && <span className={error}>{errors.mensaje.message}</span>}
              </label>

              {fallo && (
                <p className="rounded-lg border border-[#ff5f5f]/30 bg-[#ff5f5f]/10 p-2.5 text-xs text-[#ff9b9b]">
                  {fallo}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-[var(--accent)] py-3 font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
              >
                {isSubmitting ? T.demo.enviando : T.demo.boton}
              </button>
<TextoT as="p" multilinea ruta={["demo","privacidad"]} className="block text-center text-[11px] text-[#8a97b0]" />
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/** Abre el formulario desde cualquier botón. */
export const abrirDemo = () => window.dispatchEvent(new Event("abrir-demo"));
