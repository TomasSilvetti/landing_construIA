import { NextResponse } from "next/server";

/**
 * Valida la contraseña del editor contra la variable de entorno.
 * El chequeo vive en el servidor: la clave real nunca viaja al navegador.
 */
export async function POST(req: Request) {
  const { clave } = (await req.json().catch(() => ({}))) as { clave?: string };
  const esperada = process.env.EDITOR_PASSWORD;
  if (!esperada) {
    return NextResponse.json(
      { ok: false, error: "Falta configurar EDITOR_PASSWORD en el servidor" },
      { status: 500 },
    );
  }
  const ok = typeof clave === "string" && clave === esperada;
  return NextResponse.json({ ok }, { status: ok ? 200 : 401 });
}
