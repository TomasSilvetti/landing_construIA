"use client";

import { useEffect, useRef } from "react";
import Reveal from "./Reveal";
import { scrollState } from "./scrollState";
import { T } from "./textos";
import { TextoT } from "./TextoEditable";
import { abrirDemo } from "./ModalDemo";

/* ---------------------------------------------------------------- Marca ---- */

function Logo() {
  return (
    <a href="#top" className="flex items-center gap-2">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-[var(--navy)] text-sm font-bold text-white">
        C
      </span>
      <span className="nav-marca font-display text-lg">
        Constru<span style={{ color: "var(--accent)" }}>.IA</span>
      </span>
    </a>
  );
}

/* ----------------------------------------------------- Barra de progreso ---- */

export function ProgressBar() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (ref.current) {
        ref.current.style.transform = `scaleX(${scrollState.progress})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="fixed left-0 top-0 z-50 h-[3px] w-full bg-transparent">
      <div
        ref={ref}
        className="h-full w-full origin-left"
        style={{
          background: "linear-gradient(90deg, var(--accent), var(--accent-2))",
          transform: "scaleX(0)",
        }}
      />
    </div>
  );
}

/* --------------------------------------------------------------- Navbar ---- */

export function Nav() {
  return (
    <nav className="fixed left-0 top-0 z-40 w-full">
      <div className="nav-glass mx-auto mt-3 flex max-w-6xl items-center justify-between gap-4 rounded-2xl px-4 py-3 sm:px-6">
        <Logo />
        <div className="hidden items-center gap-7 text-sm md:flex">
          <TextoT as="span" ruta={["nav","producto"]} className="nav-link" />
          <TextoT as="span" ruta={["nav","como"]} className="nav-link" />
          <TextoT as="span" ruta={["nav","resultados"]} className="nav-link" />
        </div>
        <button
          onClick={abrirDemo}
          className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition-transform hover:scale-[1.03]"
        >
          <TextoT ruta={["nav","cta"]} />
        </button>
      </div>
    </nav>
  );
}

/* ----------------------------------------------------------------- Hero ---- */

export function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center"
    >
      <Reveal as="div" className="relative z-10 mb-5">
        <span className="mono rounded-full border border-[var(--border)] px-3 py-1 text-xs uppercase tracking-widest text-[var(--muted)]">
          <TextoT ruta={["hero","kicker"]} />
        </span>
      </Reveal>
      <Reveal
        as="h1"
        delay={0.05}
        className="relative z-10 max-w-4xl font-display text-5xl sm:text-6xl md:text-7xl"
      >
        <TextoT ruta={["hero","h1a"]} /><TextoT ruta={["hero","h1destacado"]} className="text-gradient" /><TextoT ruta={["hero","h1b"]} />
      </Reveal>
      <Reveal
        as="p"
        delay={0.15}
        className="relative z-10 mt-6 max-w-xl text-lg text-[var(--muted)]"
      >
        <TextoT ruta={["hero","sub"]} multilinea />
      </Reveal>
      <Reveal
        as="div"
        delay={0.25}
        className="relative z-10 mt-9 flex flex-col items-center gap-3 sm:flex-row"
      >
        <button
          onClick={abrirDemo}
          className="rounded-xl bg-[var(--accent)] px-6 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-[1.03]"
        >
          <TextoT ruta={["hero","cta1"]} />
        </button>
        {/* Botón secundario: hereda --text, así se lee tanto en claro como en
            oscuro. Con text-white desaparecía sobre el fondo claro del hero. */}
        <a
          href="#producto"
          className="rounded-xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] px-6 py-3 font-semibold text-[var(--text)] backdrop-blur-sm transition-colors hover:border-[var(--accent)]"
        >
          <TextoT ruta={["hero","cta2"]} />
        </a>
      </Reveal>

      <div className="scroll-hint absolute bottom-8 z-10 flex flex-col items-center gap-2 text-[var(--muted)]">
        <TextoT ruta={["hero","scroll"]} className="mono text-xs uppercase tracking-widest" />
        <span className="material-symbols-outlined">arrow_downward</span>
      </div>
    </section>
  );
}

