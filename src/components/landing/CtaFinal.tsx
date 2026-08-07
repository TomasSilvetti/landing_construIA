"use client";

import { useEffect, useRef, useState } from "react";
import { CLIP_CTA, CLIPS_POR_MODULO, rutaVideo, estiloCrop, ajustesCta, ajustesModulos } from "./videos";
import { T } from "./textos";
import { abrirDemo } from "./ModalDemo";
import { useEdicion } from "./edicion";
import { TextoT } from "./TextoEditable";

/**
 * Cierre de la landing: el lab computando en vivo a un lado y el pedido de
 * demo al otro. Es la última sección; después va solo el footer.
 */
/** Agarradera de arrastre para el bloque del CTA. */
function Mango({ onArrastrar, etiqueta }: {
  onArrastrar: (e: React.PointerEvent) => void; etiqueta: string;
}) {
  return (
    <button
      onPointerDown={onArrastrar}
      title={etiqueta}
      className="absolute -top-8 left-0 z-20 flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold text-white shadow-lg"
      style={{ background: "var(--accent)", cursor: "grab" }}
    >
      <span style={{ letterSpacing: -1 }}>⠿</span>{etiqueta}
    </button>
  );
}

export default function CtaFinal() {
  const vidRef = useRef<HTMLVideoElement>(null);
  const editando = useEdicion();

  const guardar = () => {
    try {
      localStorage.setItem("videosLanding", JSON.stringify({
        modulos: CLIPS_POR_MODULO, cta: CLIP_CTA,
        ajustes: ajustesModulos, cta2: ajustesCta,
      }));
    } catch { /* localStorage bloqueado */ }
    window.dispatchEvent(new Event("videos-cambiaron"));
  };

  /** Arrastrar mueve el bloque; los offsets del CTA van en % de su columna. */
  const arrastrar = (cual: "video" | "texto") => (e: React.PointerEvent) => {
    e.preventDefault();
    const caja = (e.currentTarget as HTMLElement).parentElement;
    const anchoRef = caja?.clientWidth || window.innerWidth / 2;
    const altoRef = caja?.clientHeight || window.innerHeight / 2;
    const mover = (ev: PointerEvent) => {
      const dx = (ev.movementX / anchoRef) * 100;
      const dy = (ev.movementY / altoRef) * 100;
      const r = (v: number) => Math.round(v * 10) / 10;
      if (cual === "video") {
        ajustesCta.videoX = r(ajustesCta.videoX + dx);
        ajustesCta.videoY = r(ajustesCta.videoY + dy);
      } else {
        ajustesCta.textoX = r(ajustesCta.textoX + dx);
        ajustesCta.textoY = r(ajustesCta.textoY + dy);
      }
      guardar();
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };
  // Los sliders del editor mutan `ajustesCta` fuera de React: hay que repintar.
  const [, redibujar] = useState(0);
  useEffect(() => {
    const al = () => redibujar((n) => n + 1);
    window.addEventListener("videos-cambiaron", al);
    return () => window.removeEventListener("videos-cambiaron", al);
  }, []);

  // Mismo loop acotado que las tarjetas de módulo.
  useEffect(() => {
    const v = vidRef.current;
    if (!v) return;
    const alCargar = () => { v.currentTime = CLIP_CTA.inicio; v.play().catch(() => {}); };
    const alAvanzar = () => {
      const fin = CLIP_CTA.duracion > 0 ? CLIP_CTA.inicio + CLIP_CTA.duracion : v.duration;
      if (v.currentTime >= fin || v.currentTime < CLIP_CTA.inicio - 0.1) {
        v.currentTime = CLIP_CTA.inicio;
      }
    };
    v.addEventListener("loadedmetadata", alCargar);
    v.addEventListener("timeupdate", alAvanzar);
    if (v.readyState >= 1) alCargar();
    return () => {
      v.removeEventListener("loadedmetadata", alCargar);
      v.removeEventListener("timeupdate", alAvanzar);
    };
  }, []);

  return (
    <section
      id="demo"
      className="relative mx-auto flex min-h-screen max-w-6xl items-center px-6 py-28"
    >
      <div className="grid w-full items-center gap-12 lg:grid-cols-2">
        {/* Texto */}
        <div
          className="relative"
          style={{
            width: `${ajustesCta.anchoTexto}%`,
            transform: `translate(${ajustesCta.textoX}%, ${ajustesCta.textoY}%)`,
            fontSize: `calc(1em * ${ajustesCta.escalaTexto})`,
          }}
        >
          {editando && <Mango onArrastrar={arrastrar("texto")} etiqueta="Mover texto" />}
          <span className="mono text-xs uppercase tracking-[.22em]" style={{ color: "var(--accent)" }}>
            <TextoT ruta={["ctaFinal","kicker"]} />
          </span>
          <h2 className="mt-4 font-display text-[clamp(38px,5vw,68px)] leading-[1.02]">
            <TextoT ruta={["ctaFinal","h2a"]} />
            <TextoT ruta={["ctaFinal","h2destacado"]} className="text-gradient" />
          </h2>
          <TextoT as="p" multilinea ruta={["ctaFinal","p"]} className="mt-6 max-w-md text-lg text-[var(--muted)]" />

          <ul className="mt-7 space-y-2.5 text-[15px] text-[var(--text)] opacity-85">
            {T.ctaFinal.bullets.map((b, n) => (
              <li key={b} className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[19px]" style={{ color: "var(--accent)" }}>
                  check_circle
                </span>
                <TextoT ruta={["ctaFinal","bullets",String(n)]} />
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              onClick={abrirDemo}
              className="rounded-xl bg-[var(--accent)] px-7 py-3.5 text-center font-semibold text-white shadow-lg transition-transform hover:scale-[1.03]"
            >
              <TextoT ruta={["ctaFinal","boton"]} />
            </button>
            <TextoT ruta={["ctaFinal","nota"]} className="text-sm text-[var(--muted)]" />
          </div>
        </div>

        {/* Video del lab computando */}
        <div
          className="relative"
          style={{
            width: `${ajustesCta.anchoVideo}%`,
            transform: `translate(${ajustesCta.videoX}%, ${ajustesCta.videoY}%)`,
          }}
        >
          {editando && <Mango onArrastrar={arrastrar("video")} etiqueta="Mover video" />}
          <div
            className="pointer-events-none absolute -inset-6 rounded-[28px] opacity-50 blur-3xl"
            style={{ background: "radial-gradient(circle, var(--accent), transparent 70%)" }}
            aria-hidden
          />
          <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0a0f1e] shadow-2xl">
            <div className="flex h-8 items-center gap-1.5 border-b border-[var(--border)] bg-white/5 px-3">
              {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-white/25" />)}
              <TextoT ruta={["ctaFinal","tituloVideo"]} className="mono ml-2 text-[10px] text-[#8a97b0]" />
            </div>
            <div className="relative aspect-video w-full overflow-hidden">
              <video
                ref={vidRef}
                style={estiloCrop(CLIP_CTA)}
                src={rutaVideo(CLIP_CTA.src)}
                muted loop playsInline autoPlay preload="metadata"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
