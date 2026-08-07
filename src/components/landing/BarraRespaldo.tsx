"use client";

import { useEffect, useRef, useState } from "react";
import { useEdicionCruda, setPrevia, claveGuardada } from "./edicion";
import { descargarRespaldo, restaurarRespaldo, guardarEnHistorial, leerHistorial, publicar } from "./respaldo";
import {
  iniciarHistorial, registrarCambio, deshacer, rehacer,
  sePuedeDeshacer, sePuedeRehacer,
} from "./deshacer";

/**
 * Aviso de guardado y respaldo del trabajo de edición. Escucha los eventos que
 * emiten los editores, confirma en pantalla que se guardó y deja bajar/restaurar
 * un .json con todo.
 *
 * Temporal: se borra junto con los editores.
 */
export default function BarraRespaldo() {
  const visible = useEdicionCruda();
  const [previa, setPreviaLocal] = useState(false);
  const [pasos, setPasos] = useState({ atras: false, adelante: false });
  const [publicando, setPublicando] = useState<"no" | "yendo" | "ok" | "error">("no");

  const alPublicar = async () => {
    setPublicando("yendo");
    const r = await publicar(claveGuardada());
    setPublicando(r.ok ? "ok" : "error");
    if (!r.ok) alert(r.error === "Contraseña incorrecta"
      ? "Volvé a entrar por /editor: la sesión venció."
      : `No se pudo publicar: ${r.error}`);
    setTimeout(() => setPublicando("no"), 2600);
  };
  const [guardado, setGuardado] = useState<number | null>(null);
  const [historial, setHistorial] = useState(0);
  const archivoRef = useRef<HTMLInputElement>(null);
  const reloj = useRef<number | null>(null);

  useEffect(() => {
    setHistorial(leerHistorial().length);
    iniciarHistorial();

    const alHistorial = () =>
      setPasos({ atras: sePuedeDeshacer(), adelante: sePuedeRehacer() });
    window.addEventListener("deshacer-cambio", alHistorial);
    alHistorial();

    // Atajos de teclado, salvo mientras se escribe en un campo.
    const teclas = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.isContentEditable || /INPUT|TEXTAREA/.test(el.tagName))) return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (e.shiftKey) rehacer(); else deshacer();
    };
    window.addEventListener("keydown", teclas);

    const alGuardar = () => {
      setGuardado(Date.now());
      registrarCambio();
      // Al historial va una versión por pausa de 4 s, no una por tecla.
      if (reloj.current) window.clearTimeout(reloj.current);
      reloj.current = window.setTimeout(() => {
        guardarEnHistorial();
        setHistorial(leerHistorial().length);
    iniciarHistorial();

    const alHistorial = () =>
      setPasos({ atras: sePuedeDeshacer(), adelante: sePuedeRehacer() });
    window.addEventListener("deshacer-cambio", alHistorial);
    alHistorial();

    // Atajos de teclado, salvo mientras se escribe en un campo.
    const teclas = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.isContentEditable || /INPUT|TEXTAREA/.test(el.tagName))) return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (e.shiftKey) rehacer(); else deshacer();
    };
    window.addEventListener("keydown", teclas);
      }, 4000);
    };
    window.addEventListener("textos-cambiaron", alGuardar);
    window.addEventListener("videos-cambiaron", alGuardar);

    // Último recurso: si se cierra la pestaña, queda una versión en el historial.
    const alSalir = () => guardarEnHistorial();
    window.addEventListener("beforeunload", alSalir);

    return () => {
      window.removeEventListener("textos-cambiaron", alGuardar);
      window.removeEventListener("videos-cambiaron", alGuardar);
      window.removeEventListener("beforeunload", alSalir);
      window.removeEventListener("deshacer-cambio", alHistorial);
      window.removeEventListener("keydown", teclas);
      if (reloj.current) window.clearTimeout(reloj.current);
    };
  }, []);

  if (!visible) return null;

  const hace = guardado ? Math.round((Date.now() - guardado) / 1000) : null;

  return (
    <div
      className="fixed bottom-3 left-[15.5rem] z-[70] flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-xs backdrop-blur-md"
      style={{ background: "rgba(10,15,28,.94)" }}
    >
      <span
        className="h-2 w-2 rounded-full transition-colors"
        style={{ background: hace !== null && hace < 3 ? "#7ee3c6" : "#4a5568" }}
      />
      <span className="text-[#8a97b0]">
        {guardado ? "Guardado" : "Sin cambios"}
        {historial > 0 && <span className="ml-1 opacity-60">· {historial} versiones</span>}
      </span>

      <span className="mx-1 h-4 w-px bg-white/10" />

      <button
        onClick={alPublicar}
        disabled={publicando === "yendo"}
        title="Sube los cambios al servidor para que los vea todo el mundo. Hasta que no publiques, solo se ven en este navegador."
        className="rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-60"
        style={{
          background: publicando === "ok" ? "#7ee3c6" : publicando === "error" ? "#ff6b6b" : "#ffd166",
          color: "#06122e",
        }}
      >
        {publicando === "yendo" ? "Publicando…"
          : publicando === "ok" ? "✓ Publicado"
          : publicando === "error" ? "✕ Falló"
          : "🌐 Publicar"}
      </button>

      <span className="mx-1 h-4 w-px bg-white/10" />

      <button
        onClick={deshacer}
        disabled={!pasos.atras}
        title="Deshacer (Ctrl+Z)"
        className="rounded-md px-1.5 py-1 text-[13px] transition-colors disabled:opacity-25"
        style={{ color: pasos.atras ? "#e9edf6" : "#8a97b0" }}
      >↶</button>
      <button
        onClick={rehacer}
        disabled={!pasos.adelante}
        title="Rehacer (Ctrl+Shift+Z)"
        className="rounded-md px-1.5 py-1 text-[13px] transition-colors disabled:opacity-25"
        style={{ color: pasos.adelante ? "#e9edf6" : "#8a97b0" }}
      >↷</button>

      <span className="mx-1 h-4 w-px bg-white/10" />

      <button
        onClick={() => { const v = !previa; setPreviaLocal(v); setPrevia(v); }}
        title="Oculta los bordes punteados y los cursores de edición para ver la landing como la ve un visitante. Los cambios se siguen guardando."
        className="rounded-md px-2 py-1 text-[11px] font-semibold transition-colors"
        style={{
          background: previa ? "#7ee3c6" : "rgba(255,255,255,.08)",
          color: previa ? "#06122e" : "#8a97b0",
        }}
      >
        👁 {previa ? "Editando…" : "Vista previa"}
      </button>

      <span className="mx-1 h-4 w-px bg-white/10" />

      <button
        onClick={descargarRespaldo}
        title="Bajar un .json con todo el trabajo"
        className="text-[#8a97b0] hover:text-white"
      >⬇</button>
      <button
        onClick={() => archivoRef.current?.click()}
        title="Restaurar desde un .json"
        className="text-[#8a97b0] hover:text-white"
      >⬆</button>
      <input
        ref={archivoRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) restaurarRespaldo(f).catch(() => alert("El archivo no es un respaldo válido"));
        }}
      />
    </div>
  );
}
