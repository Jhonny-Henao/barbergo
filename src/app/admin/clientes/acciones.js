'use server';
import { exigirAdmin } from '@/lib/sesion';
import { volver } from '@/lib/mensajes';

export async function guardarNota(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const { error } = await db.from('clientes').update({ notas: String(formData.get('notas')).slice(0, 300) })
    .eq('id', String(formData.get('id'))).eq('barberia_id', barberiaId);
  volver('/admin/clientes', error ? 'error' : 'ok', error ? 'No se pudo guardar' : 'Nota guardada');
}
