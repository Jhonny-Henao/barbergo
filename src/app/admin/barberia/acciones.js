'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { clienteAdmin } from '@/lib/supabase/admin';
import { volver, validar } from '@/lib/mensajes';

const RUTA = '/admin/barberia';

export async function guardarDatos(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ nombre: z.string().trim().min(2, 'Falta el nombre').max(60), direccion: z.string().trim().max(120) }), formData, RUTA);
  const { error } = await clienteAdmin().from('barberias').update({ nombre: d.nombre, direccion: d.direccion || null }).eq('id', barberiaId);
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo guardar' : 'Guardado');
}
