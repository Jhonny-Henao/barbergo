import { timingSafeEqual } from 'node:crypto';
import { clienteAdmin } from '@/lib/supabase/admin';
import { enviarAviso, pushListo } from '@/lib/push';
import { diasParaVencer } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';
import { tipoRecordatorio, avisoVencimiento } from '@/lib/vencimiento';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function autorizado(request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return false;
  const a = Buffer.from(request.headers.get('authorization') ?? '');
  const b = Buffer.from(`Bearer ${secreto}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Cada mañana (08:00 Colombia) Vercel llama aquí. Avisa por push a los admins de las barberías que vencen en
 * 3 días (o menos, si un día no corrió) y a las que vencen hoy. Cada aviso se registra para no repetirlo.
 * Al final manda un resumen a los superadmin, con quiénes no tienen avisos activados (esos van por WhatsApp).
 */
export async function GET(request) {
  if (!autorizado(request)) return Response.json({ error: 'No autorizado' }, { status: 401 });
  if (!pushListo()) return Response.json({ ok: false, motivo: 'Faltan las llaves de avisos (VAPID)' }, { status: 503 });

  const db = clienteAdmin();
  const hoy = fechaBogota();
  const { data: barberias, error } = await db.from('barberias')
    .select('id, nombre, suscripciones(vence_el)').eq('activa', true);
  if (error) return Response.json({ ok: false, motivo: 'No se pudo leer las barberías' }, { status: 500 });

  const resumen = [];
  for (const b of barberias ?? []) {
    const susc = Array.isArray(b.suscripciones) ? b.suscripciones[0] : b.suscripciones;
    if (!susc) continue;
    const dias = diasParaVencer(susc, hoy);
    const tipo = tipoRecordatorio(dias);
    if (tipo === null) continue;

    const { error: e } = await db.from('recordatorios_suscripcion').insert({ barberia_id: b.id, vence_el: susc.vence_el, dias: tipo });
    if (e) { if (e.code !== '23505') console.error('Recordatorio no registrado', e.message); continue; } // ya enviado, o falla: no insistir

    const { data: admins } = await db.from('equipo').select('usuario_id').eq('barberia_id', b.id).eq('rol', 'admin').eq('activo', true);
    const aviso = avisoVencimiento(dias, susc.vence_el);
    const llegados = (await Promise.all((admins ?? []).map((a) => enviarAviso(a.usuario_id, aviso)))).reduce((t, n) => t + n, 0);
    resumen.push({ nombre: b.nombre, dias, llegados });
  }

  if (resumen.length) {
    const { data: supers } = await db.from('perfiles').select('id').eq('es_superadmin', true);
    const cuerpo = resumen.map((r) => `${r.nombre}: ${r.dias === 0 ? 'hoy' : `${r.dias} d`}${r.llegados ? '' : ' (sin avisos, escríbele)'}`).join(' · ');
    await Promise.all((supers ?? []).map((s) => enviarAviso(s.id, { titulo: `${resumen.length} suscripción${resumen.length === 1 ? '' : 'es'} por vencer`, cuerpo, url: '/super' })));
  }
  return Response.json({ ok: true, fecha: hoy, avisadas: resumen });
}
