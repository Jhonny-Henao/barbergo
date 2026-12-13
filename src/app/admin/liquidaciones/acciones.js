'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { volver, validar } from '@/lib/mensajes';
import { esFecha } from '@/lib/tiempo';

const RUTA = '/admin/liquidaciones';
const fecha = z.string().refine(esFecha, 'Fecha no válida');
const uuid = z.uuid('Dato no válido');

export async function liquidar(formData) {
  const { db } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ equipo: uuid, desde: fecha, hasta: fecha }), formData, RUTA);
  const { error } = await db.rpc('liquidar', { p_equipo: d.equipo, p_desde: d.desde, p_hasta: d.hasta });
  // P0001 = mensaje escrito por nosotros en la función.
  if (error) volver(RUTA, 'error', error.code === 'P0001' ? error.message : 'No se pudo liquidar. ¿Ejecutaste la migración 002?');
  volver(RUTA, 'ok', 'Liquidación creada. Márcala como pagada cuando entregues la plata');
}

export async function marcarPagada(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const { id } = validar(z.object({ id: uuid }), formData, RUTA);
  const { error } = await db.from('liquidaciones').update({ pagada_en: new Date().toISOString() })
    .eq('id', id).eq('barberia_id', barberiaId).is('pagada_en', null);
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo marcar' : 'Marcada como pagada');
}

export async function anular(formData) {
  const { db } = await exigirAdmin({ escribir: true });
  const { id } = validar(z.object({ id: uuid }), formData, RUTA);
  const { error } = await db.rpc('anular_liquidacion', { p_id: id });
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo anular' : 'Liquidación anulada');
}

export async function crearAdelanto(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ equipo: uuid, monto: z.coerce.number().int().positive('Monto no válido'), fecha, motivo: z.string().max(100) }), formData, RUTA);
  const { error } = await db.from('adelantos').insert({ barberia_id: barberiaId, equipo_id: d.equipo, monto: d.monto, fecha: d.fecha, motivo: d.motivo });
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo guardar el adelanto' : 'Adelanto registrado');
}

export async function borrarAdelanto(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const { id } = validar(z.object({ id: uuid }), formData, RUTA);
  const { error } = await db.from('adelantos').delete().eq('id', id).eq('barberia_id', barberiaId).is('liquidacion_id', null);
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo borrar' : 'Adelanto borrado');
}
