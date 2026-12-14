'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { crearUsuario, clienteAdmin } from '@/lib/supabase/admin';
import { volver, validar } from '@/lib/mensajes';

const RUTA = '/admin/equipo';

export async function crearBarbero(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({
    nombre: z.string().trim().min(2, 'Falta el nombre'), correo: z.email('Correo no válido'),
    clave: z.string().min(10, 'La contraseña debe tener 10 caracteres o más'),
    comision: z.coerce.number().min(0).max(100),
  }), formData, RUTA);
  let fallo;
  try {
    const usuario_id = await crearUsuario({ correo: d.correo, clave: d.clave, nombre: d.nombre });
    // barberiaId sale de la sesión, nunca del formulario.
    const { error } = await clienteAdmin().from('equipo')
      .insert({ barberia_id: barberiaId, usuario_id, nombre_publico: d.nombre, comision_pct: d.comision });
    if (error) fallo = 'No se pudo agregar al equipo';
  } catch (e) { fallo = e.message; }
  if (fallo) volver(RUTA, 'error', fallo);
  volver(RUTA, 'ok', 'Barbero creado');
}

export async function actualizarBarbero(formData) {
  const { db, barberiaId, miembro } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ id: z.uuid(), comision: z.coerce.number().min(0).max(100) }), formData, RUTA);
  const activo = formData.get('activo') === 'on' || d.id === miembro.id; // no puedes desactivarte
  const { error } = await db.from('equipo')
    .update({ comision_pct: d.comision, activo, atiende_clientes: formData.get('atiende') === 'on' })
    .eq('id', d.id).eq('barberia_id', barberiaId);
  if (error) volver(RUTA, 'error', 'No se pudo guardar');
  if (!activo) {
    const { count } = await db.from('citas').select('id', { count: 'exact', head: true })
      .eq('equipo_id', d.id).eq('estado', 'confirmada').gt('inicio', new Date().toISOString());
    if (count) volver(RUTA, 'error', `Guardado, pero tiene ${count} citas pendientes: pásalas a otro barbero o cancélalas en Citas, y avisa a los clientes`);
  }
  volver(RUTA, 'ok', 'Guardado');
}

/** El admin cambia la clave de SUS barberos (no la de otros admins). */
export async function restablecerClave(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ id: z.uuid(), clave: z.string().min(10, 'La contraseña debe tener 10 caracteres o más') }), formData, RUTA);
  const db = clienteAdmin();
  const { data: m } = await db.from('equipo').select('usuario_id, perfiles(es_superadmin)')
    .eq('id', d.id).eq('barberia_id', barberiaId).eq('rol', 'barbero').maybeSingle();
  if (!m || m.perfiles?.es_superadmin) volver(RUTA, 'error', 'No puedes cambiar esa contraseña');
  // Si la persona también trabaja en otra barbería, solo ella puede cambiarla.
  const { count } = await db.from('equipo').select('id', { count: 'exact', head: true }).eq('usuario_id', m.usuario_id);
  if (count !== 1) volver(RUTA, 'error', 'No puedes cambiar esa contraseña');
  const { error } = await db.auth.admin.updateUserById(m.usuario_id, { password: d.clave });
  volver(RUTA, error ? 'error' : 'ok', error ? 'No se pudo cambiar' : 'Contraseña cambiada. Entrégasela en privado');
}
