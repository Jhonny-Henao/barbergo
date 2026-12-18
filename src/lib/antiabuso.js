import 'server-only';
import { createHmac } from 'node:crypto';
import { headers } from 'next/headers';
import { clienteAdmin } from './supabase/admin.js';
import { limitesReserva } from './limites.js';

// No se guarda la IP ni el celular: solo una huella.
const huella = (texto) => createHmac('sha256', process.env.SUPABASE_SECRET_KEY).update(texto).digest('hex');

/** Devuelve un mensaje si la reserva debe rechazarse, o null si puede seguir. */
export async function revisarAbuso({ barberiaId, celular, captcha }) {
  const h = await headers();
  // Vercel escribe estas cabeceras. En otro hosting, confirmar que no las pueda inventar el visitante.
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'sin-ip';

  const conRobots = Boolean(process.env.TURNSTILE_SECRET_KEY);
  if (conRobots) {
    let humano = false;
    try {
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: String(captcha ?? ''), remoteip: ip }),
        signal: AbortSignal.timeout(8000),
      });
      humano = (await r.json()).success === true;
    } catch (e) { console.error('Turnstile no respondió', e.message); }
    if (!humano) return 'Confirma que no eres un robot y vuelve a intentar';
  }

  const db = clienteAdmin();
  for (const [clave, maximo, minutos, mensaje] of limitesReserva({ barberiaId, ip, celular, verificado: conRobots })) {
    const { data, error } = await db.rpc('permitir', { p_clave: huella(clave), p_maximo: maximo, p_minutos: minutos });
    if (error) { console.error('Límite de intentos (¿falta la migración 003?)', error.message); return 'No se pudo reservar. Intenta más tarde'; }
    if (!data) return mensaje;
  }
  return null;
}
