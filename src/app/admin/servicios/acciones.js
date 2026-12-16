'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { volver, validar } from '@/lib/mensajes';

const RUTA = '/admin/servicios';
const datos = {
  nombre: z.string().trim().min(2, 'Falta el nombre'),
  duracion: z.coerce.number().int().min(5, 'Duración mínima 5 minutos').max(480),
  precio: z.coerce.number().int().min(0),
};

/** Crea o edita un servicio y deja marcados los barberos que lo hacen. */
export async function guardarServicio(formData) {
  const { db, barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ id: z.uuid().or(z.literal('')), ...datos }), formData, RUTA);
  const fila = { barberia_id: barberiaId, nombre: d.nombre, duracion_min: d.duracion, precio: d.precio,
    activo: d.id ? formData.get('activo') === 'on' : true };
  const consulta = d.id
    ? db.from('servicios').update(fila).eq('id', d.id).eq('barberia_id', barberiaId)
    : db.from('servicios').insert(fila);
  const { data: s, error } = await consulta.select('id').single();
  if (error) volver(RUTA, 'error', 'No se pudo guardar');

  await db.from('equipo_servicios').delete().eq('servicio_id', s.id).eq('barberia_id', barberiaId);
  // Precio propio de cada barbero (opcional): vacío o igual al general = usa el general.
  const filas = formData.getAll('barberos').map((equipo_id) => {
    const texto = String(formData.get(`precio_${equipo_id}`) ?? '').trim();
    const propio = texto === '' ? null : z.coerce.number().int().min(0).safeParse(texto);
    if (propio && !propio.success) volver(RUTA, 'error', 'El precio de cada barbero debe ser un número entero');
    return { barberia_id: barberiaId, servicio_id: s.id, equipo_id, precio: propio && propio.data !== d.precio ? propio.data : null };
  });
  if (filas.length) {
    const r = await db.from('equipo_servicios').insert(filas);
    if (r.error) volver(RUTA, 'error', 'No se pudieron asignar los barberos');
  }
  volver(RUTA, 'ok', 'Servicio guardado');
}
