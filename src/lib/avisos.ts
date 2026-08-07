/**
 * Envío del aviso de "demo pedida" por los canales que estén configurados.
 * Cada uno es independiente: si falta su credencial, se saltea y queda dicho
 * en el resultado. Así se puede empezar con uno y sumar otro después.
 */

export type Resultado = Record<string, string>;

/** Telegram. Gratis, sin límites y sin cuenta de empresa. */
export async function porTelegram(texto: string): Promise<string | null> {
  const token = process.env.TELEGRAM_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: texto }),
    });
    return r.ok ? "enviado" : `error HTTP ${r.status}`;
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
}

/** WhatsApp por Twilio. Pago, pero tiene un sandbox gratis para probar. */
export async function porTwilio(texto: string, destino: string): Promise<string | null> {
  const sid = process.env.TWILIO_SID;
  const token = process.env.TWILIO_TOKEN;
  const desde = process.env.TWILIO_WHATSAPP_FROM; // p. ej. whatsapp:+14155238886
  if (!sid || !token || !desde) return null;
  try {
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ From: desde, To: `whatsapp:+${destino}`, Body: texto }),
    });
    return r.ok ? "enviado" : `error HTTP ${r.status}: ${await r.text()}`;
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
}

/** WhatsApp por la API oficial de Meta. */
export async function porMeta(texto: string, destino: string): Promise<string | null> {
  const token = process.env.META_WA_TOKEN;
  const id = process.env.META_WA_PHONE_ID;
  if (!token || !id) return null;
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${id}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: destino,
        type: "text",
        text: { body: texto },
      }),
    });
    return r.ok ? "enviado" : `error HTTP ${r.status}: ${await r.text()}`;
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
}

/** CallMeBot. Gratis, pero el bot suele estar lleno y no acepta altas. */
export async function porCallMeBot(texto: string, destino: string): Promise<string | null> {
  const clave = process.env.CALLMEBOT_APIKEY;
  if (!clave) return null;
  try {
    const url =
      `https://api.callmebot.com/whatsapp.php?phone=${destino}` +
      `&text=${encodeURIComponent(texto)}&apikey=${clave}`;
    const r = await fetch(url);
    return r.ok ? "enviado" : `error HTTP ${r.status}`;
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
}
