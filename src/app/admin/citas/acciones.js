'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { volver, validar } from '@/lib/mensajes';
import { esFecha } from '@/lib/tiempo';

export async function pasarCita(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const f = String(formData.get('fecha'));
  const ruta = esFecha(f) ? `/admin/citas?fecha=${f}` : '/admin/citas';
  const d = validar(z.object({ id: z.uuid(), barbero: z.uuid('Elige un barbero') }), formData, ruta);
  const { data: nuevo } = await db.from('equipo').select('id, comision_pct').eq('id', d.barbero)
    .eq('barberia_id', barberiaId).eq('activo', true).eq('atiende_clientes', true).maybeSingle();
  if (!nuevo) volver(ruta, 'error', 'Ese barbero no está disponible');
  // La comisión pasa a ser la del barbero que va a atender.
  const { data, error } = await db.from('citas').update({ equipo_id: nuevo.id, comision_pct: nuevo.comision_pct })
    .eq('id', d.id).eq('barberia_id', barberiaId).eq('estado', 'confirmada').select('id');
  if (error?.code === '23P01') volver(ruta, 'error', 'Ese barbero ya tiene una cita a esa hora');
  if (error || !data?.length) volver(ruta, 'error', 'No se pudo pasar la cita');
  volver(ruta, 'ok', 'Cita reasignada. Avísale al cliente');
}
