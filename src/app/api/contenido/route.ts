import { NextResponse } from "next/server";
import { put, head } from "@vercel/blob";

/**
 * Contenido editable de la landing (textos, videos y encuadres).
 *
 * GET  lo devuelve para que la página lo aplique: así lo que se publica lo ve
 *      cualquiera, no solo el navegador donde se editó.
 * POST lo guarda. Pide la contraseña, que se valida ACÁ contra una variable de
 *      entorno; del lado del cliente nunca vive la clave real.
 */

const ARCHIVO = "landing/contenido.json";

const claveOk = (v: unknown) =>
  typeof v === "string" && v.length > 0 && v === process.env.EDITOR_PASSWORD;

export async function GET() {
  try {
    const info = await head(ARCHIVO).catch(() => null);
    if (!info) return NextResponse.json({ ok: true, contenido: null });
    // `head` da la URL; el contenido se baja de ahí.
    const r = await fetch(info.url, { cache: "no-store" });
    const contenido = await r.json();
    return NextResponse.json(
      { ok: true, contenido, actualizado: info.uploadedAt },
      // Un minuto de caché en el borde: la landing no necesita el dato al
      // instante y así no se pega al blob en cada visita.
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const cuerpo = await req.json().catch(() => null);
  if (!cuerpo || !claveOk(cuerpo.clave)) {
    return NextResponse.json({ ok: false, error: "Contraseña incorrecta" }, { status: 401 });
  }
  if (!cuerpo.contenido || typeof cuerpo.contenido !== "object") {
    return NextResponse.json({ ok: false, error: "Falta el contenido" }, { status: 400 });
  }
  try {
    await put(ARCHIVO, JSON.stringify(cuerpo.contenido), {
      // Público: son los textos de la landing, no hay nada reservado, y así
      // se sirven por CDN sin tener que firmar cada lectura.
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
