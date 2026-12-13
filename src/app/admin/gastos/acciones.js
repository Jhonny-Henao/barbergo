'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { volver, validar } from '@/lib/mensajes';
import { esFecha } from '@/lib/tiempo';

const RUTA = '/admin/gastos';

export async function crearGasto(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({
    categoria: z.string().trim().min(2, 'Falta la categoría').max(60),
    monto: z.coerce.number().int().positive('Monto no válido'),
    fecha: z.string().refine(esFecha, 'Fecha no válida'),
  }), formData, RUTA);
  const { error } = await db.from('gastos').insert({ barberia_id: barberiaId, ...d });
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo guardar' : 'Gasto registrado');
}

export async function borrarGasto(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const { id } = validar(z.object({ id: z.uuid() }), formData, RUTA);
  const { error } = await db.from('gastos').delete().eq('id', id).eq('barberia_id', barberiaId);
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo borrar' : 'Gasto borrado');
}
