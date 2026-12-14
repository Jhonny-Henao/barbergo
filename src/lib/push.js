import 'server-only';
import { after } from 'next/server';
import { sendNotification } from 'web-push';
import { clienteAdmin } from './supabase/admin.js';
import { destinoValido } from './push-destino.js';
import { fechaBogota, hora, diaCorto } from './tiempo.js';

export const pushListo = () => Boolean(
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);

/** Envía a todos los dispositivos de un usuario. Devuelve a cuántos llegó al servicio de avisos. */
export async function enviarAviso(usuarioId, aviso) {
  const db = clienteAdmin();
  const { data } = await db.from('dispositivos_push').select('id, endpoint, claves').eq('usuario_id', usuarioId);
  const resultados = await Promise.all((data ?? []).filter((d) => destinoValido(d.endpoint)).map(async (d) => {
    try {
      await sendNotification({ endpoint: d.endpoint, keys: d.claves }, JSON.stringify(aviso), {
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT,
          publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
          privateKey: process.env.VAPID_PRIVATE_KEY,
        },
        TTL: 86400,
        timeout: 8000,
      });
      return 1;
    } catch (e) {
      // 404 o 410: el dispositivo ya no existe.
      if (e.statusCode === 404 || e.statusCode === 410) await db.from('dispositivos_push').delete().eq('id', d.id);
      else console.error('Aviso no enviado', e.statusCode ?? e.message);
      return 0;
    }
  }));
  return resultados.reduce((t, n) => t + n, 0);
}

/**
 * Avisa al barbero sobre una cita, después de responder (no hace esperar a nadie y si falla no rompe nada).
 * equipoId: a quién avisar si no es el barbero actual de la cita. excepto: quien hizo el cambio.
 */
export function avisarBarbero(citaId, titulo, { equipoId, excepto } = {}) {
  if (!pushListo()) return;
  after(async () => {
    try {
      const db = clienteAdmin();
      const { data: c } = await db.from('citas').select('inicio, equipo_id, clientes(nombre), servicios(nombre)').eq('id', citaId).maybeSingle();
      if (!c) return;
      const { data: m } = await db.from('equipo').select('usuario_id').eq('id', equipoId ?? c.equipo_id).eq('activo', true).maybeSingle();
      if (!m || m.usuario_id === excepto) return;
      const fecha = fechaBogota(new Date(c.inicio));
      await enviarAviso(m.usuario_id, {
        titulo,
        cuerpo: `${c.clientes?.nombre}, ${diaCorto(fecha)} a las ${hora(c.inicio)} (${c.servicios?.nombre})`,
        url: `/barbero?fecha=${fecha}`,
      });
    } catch (e) { console.error('Aviso no enviado', e.message); }
  });
}
