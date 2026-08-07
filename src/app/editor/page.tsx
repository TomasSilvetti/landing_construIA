"use client";

import { useEffect, useState } from "react";
import { leerEdicion, setEdicion, verificarClave } from "@/components/landing/edicion";
import { descargarRespaldo, restaurarRespaldo, leerHistorial } from "@/components/landing/respaldo";

/**
 * Panel de control del modo edición de la landing. Pide una contraseña y deja
 * prender o apagar las herramientas; el estado queda en el navegador, así que
 * al volver a la landing ya está aplicado.
 */
export default function PaginaEditor() {
  const [entro, setEntro] = useState(false);
  const [clave, setClave] = useState("");
  const [error, setError] = useState(false);
  const [activa, setActiva] = useState(false);
  const [versiones, setVersiones] = useState(0);

  useEffect(() => {
    // Si ya estaba encendido, no hace falta pedir la clave otra vez.
    if (leerEdicion()) { setEntro(true); setActiva(true); }
    setVersiones(leerHistorial().length);
  }, []);

  const [verificando, setVerificando] = useState(false);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerificando(true);
    const ok = await verificarClave(clave);
    setVerificando(false);
    if (ok) { setEntro(true); setError(false); }
    else { setError(true); setClave(""); }
  };

  const alternar = (v: boolean) => { setEdicion(v); setActiva(v); };

  return (
    <main className="grid min-h-screen place-content-center bg-[#070b16] px-6 text-[#e9edf6]">
      <div className="w-[min(92vw,420px)] rounded-2xl border border-white/10 bg-white/[0.03] p-7 backdrop-blur">
        <h1 className="font-display text-2xl">
          Constru<span className="text-[#5b8cff]">.IA</span>
          <span className="ml-2 text-sm font-normal text-[#8a97b0]">· editor</span>
        </h1>

        {!entro ? (
          <form onSubmit={entrar} className="mt-6">
            <label className="block text-sm text-[#8a97b0]">
              Contraseña
              <input
                type="password"
                autoFocus
                value={clave}
                onChange={(e) => { setClave(e.target.value); setError(false); }}
                className="mt-1.5 w-full rounded-xl border bg-black/40 px-3 py-2.5 text-[#e9edf6] outline-none"
                style={{ borderColor: error ? "#ff6b6b" : "rgba(255,255,255,.12)" }}
              />
            </label>
            {error && <p className="mt-2 text-xs text-[#ff8a8a]">Contraseña incorrecta.</p>}
            <button
              type="submit"
              disabled={verificando}
              className="mt-4 w-full rounded-xl bg-[#5b8cff] py-2.5 font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              {verificando ? "Verificando…" : "Entrar"}
            </button>
          </form>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-4">
              <div>
                <p className="font-semibold">Herramientas de edición</p>
                <p className="text-xs text-[#8a97b0]">
                  {activa ? "Encendidas en la landing" : "Apagadas"}
                </p>
              </div>
              <button
                onClick={() => alternar(!activa)}
                aria-label="Encender o apagar la edición"
                className="relative h-7 w-12 flex-none rounded-full transition-colors"
                style={{ background: activa ? "#7ee3c6" : "rgba(255,255,255,.15)" }}
              >
                <span
                  className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all"
                  style={{ left: activa ? 26 : 4 }}
                />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#8a97b0]">
              Con esto encendido, en la landing podés <b className="text-white">arrastrar</b> las
              cards para moverlas y hacer <b className="text-white">doble clic</b> sobre cualquier
              texto para editarlo. Un clic simple abre el panel de ese elemento.
            </p>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2 text-xs uppercase tracking-wider text-[#8a97b0]">
                Respaldo {versiones > 0 && <span className="opacity-60">· {versiones} versiones</span>}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={descargarRespaldo}
                  className="flex-1 rounded-lg border border-white/10 py-2 text-sm text-[#8a97b0] hover:text-white"
                >⬇ Bajar</button>
                <label className="flex-1 cursor-pointer rounded-lg border border-white/10 py-2 text-center text-sm text-[#8a97b0] hover:text-white">
                  ⬆ Restaurar
                  <input
                    type="file" accept="application/json" className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) restaurarRespaldo(f).catch(() => alert("El archivo no es un respaldo válido"));
                    }}
                  />
                </label>
              </div>
            </div>

            <a
              href="/"
              className="mt-5 block rounded-xl bg-white/5 py-2.5 text-center text-sm hover:bg-white/10"
            >
              Ir a la landing →
            </a>
          </>
        )}
      </div>
    </main>
  );
}
