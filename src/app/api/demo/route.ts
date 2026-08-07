import { NextResponse } from "next/server";
import { Resend } from "resend";
import { esquemaDemo } from "@/lib/demo";
import { porTelegram, porTwilio, porMeta, porCallMeBot } from "@/lib/avisos";

/**
 * Recibe un pedido de demo y avisa por email y por WhatsApp.
 *
 * Las credenciales van por variables de entorno; si falta alguna, ese canal se
 * saltea y queda registrado en el log del servidor. La respuesta dice qué
 * canales salieron, así el problema no pasa inadvertido.
 */

// Varios destinatarios separados por coma en DEMO_EMAIL.
const DESTINO_MAIL = (process.env.DEMO_EMAIL ?? "silvetti.tomas7@gmail.com,gastonsilvetti00@gmail.com")
  .split(",").map((s) => s.trim()).filter(Boolean);
const DESTINO_WSP = process.env.DEMO_WHATSAPP ?? "5491133215596";

export async function POST(req: Request) {
  const cuerpo = await req.json().catch(() => null);
  const parseo = esquemaDemo.safeParse(cuerpo);
  if (!parseo.success) {
    return NextResponse.json(
      { ok: false, errores: parseo.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const d = parseo.data;
  const cuando = new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
  const texto =
    `Nueva demo pedida en Constru.IA\n\n` +
    `Empresa: ${d.empresa}\n` +
    `Contacto: ${d.contacto}\n` +
    `Teléfono: ${d.telefono}\n` +
    `Email: ${d.email}\n` +
    (d.mensaje ? `\nMensaje:\n${d.mensaje}\n` : "") +
    `\n${cuando}`;

  const canales: Record<string, string> = {};

  /* --- Email ---------------------------------------------------------- */
  const claveResend = process.env.RESEND_API_KEY;
  if (claveResend) {
    try {
      const resend = new Resend(claveResend);
      const { error } = await resend.emails.send({
        from: process.env.RESEND_FROM ?? "Constru.IA <onboarding@resend.dev>",
        to: DESTINO_MAIL,
        replyTo: d.email,
        subject: `Demo pedida · ${d.empresa}`,
        text: texto,
      });
      canales.email = error ? `error: ${error.message}` : "enviado";
    } catch (e) {
      canales.email = `error: ${(e as Error).message}`;
    }
  } else {
    canales.email = "sin configurar (falta RESEND_API_KEY)";
  }

  /* --- Aviso al teléfono ---------------------------------------------- */
  // Se prueban todos los canales configurados; alcanza con tener uno.
  const canalesTel: [string, Promise<string | null>][] = [
    ["telegram", porTelegram(texto)],
    ["twilio", porTwilio(texto, DESTINO_WSP)],
    ["meta", porMeta(texto, DESTINO_WSP)],
    ["callmebot", porCallMeBot(texto, DESTINO_WSP)],
  ];
  for (const [nombre, promesa] of canalesTel) {
    const r = await promesa;
    if (r !== null) canales[nombre] = r;
  }
  if (!canalesTel.some(([n]) => canales[n])) {
    canales.telefono = "sin configurar";
  }

  // Siempre queda en el log del servidor: si los dos canales fallan, el pedido
  // no se pierde.
  console.log("[demo]", canales, "\n" + texto);

  const algunoSalio = Object.values(canales).includes("enviado");
  return NextResponse.json({ ok: true, entregado: algunoSalio, canales });
}
