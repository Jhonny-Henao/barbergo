'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { volver, validar } from '@/lib/mensajes';
import { aInstante, esFecha } from '@/lib/tiempo';

const hora = z.string().regex(/^\d{2}:\d{2}/, 'Hora no válida');

/** Reemplaza el horario semanal: mismas horas para los días marcados (con descanso opcional). */
export async function guardarHorario(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const equipo_id = String(formData.get('equipo_id'));
  const ruta = `/admin/horarios?barbero=${encodeURIComponent(equipo_id)}`;
  const d = validar(z.object({ desde: hora, hasta: hora, pausa_desde: z.string(), pausa_hasta: z.string() }), formData, ruta);
  const tramos = d.pausa_desde && d.pausa_hasta ? [[d.desde, d.pausa_desde], [d.pausa_hasta, d.hasta]] : [[d.desde, d.hasta]];
  if (tramos.some(([a, b]) => b <= a)) volver(ruta, 'error', 'Revisa el orden de las horas');
  const filas = formData.getAll('dias').flatMap((dia) =>
    tramos.map(([desde, hasta]) => ({ barberia_id: barberiaId, equipo_id, dia_semana: Number(dia), desde, hasta })));
  const borrado = await db.from('horarios').delete().eq('barberia_id', barberiaId).eq('equipo_id', equipo_id);
  if (borrado.error) volver(ruta, 'error', 'No se pudo guardar');
  if (filas.length) {
    const r = await db.from('horarios').insert(filas);
    if (r.error) volver(ruta, 'error', 'No se pudo guardar el horario');
  }
  volver(ruta, 'ok', 'Horario guardado');
}

export async function bloquear(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const equipo_id = String(formData.get('equipo_id'));
  const ruta = `/admin/horarios?barbero=${encodeURIComponent(equipo_id)}`;
  const d = validar(z.object({ fecha: z.string().refine(esFecha, 'Fecha no válida'), desde: hora, hasta: hora, motivo: z.string().max(100) }), formData, ruta);
  const { error } = await db.from('bloqueos').insert({
    barberia_id: barberiaId, equipo_id, motivo: d.motivo,
    inicio: aInstante(d.fecha, d.desde).toISOString(), fin: aInstante(d.fecha, d.hasta).toISOString(),
  });
  volver(ruta, error ? 'error' : 'ok', error ? 'No se pudo bloquear (revisa las horas)' : 'Horas bloqueadas');
}

export async function quitarBloqueo(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const ruta = `/admin/horarios?barbero=${encodeURIComponent(String(formData.get('equipo_id')))}`;
  const { error } = await db.from('bloqueos').delete().eq('id', String(formData.get('id'))).eq('barberia_id', barberiaId);
  volver(ruta, error ? 'error' : 'ok', error ? 'No se pudo quitar' : 'Bloqueo quitado');
}
