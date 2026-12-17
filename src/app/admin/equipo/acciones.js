'use server';
import { z } from 'zod';
import { exigirAdmin } from '@/lib/sesion';
import { crearUsuario, clienteAdmin } from '@/lib/supabase/admin';
import { volver, validar } from '@/lib/mensajes';
import { normalizarCelular } from '@/lib/reglas';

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

/** El admin corrige los datos de SUS barberos: nombre, celular y correo de acceso. */
export async function editarBarbero(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({
    id: z.uuid(), nombre: z.string().trim().min(2, 'Falta el nombre').max(60),
    celular: z.string().trim().max(20), correo: z.email('Correo no válido'),
  }), formData, RUTA);
  const telefono = d.celular ? normalizarCelular(d.celular) : null;
  if (d.celular && !telefono) volver(RUTA, 'error', 'Celular no válido');

  const db = clienteAdmin();
  const { data: m } = await db.from('equipo').select('usuario_id').eq('id', d.id).eq('barberia_id', barberiaId).eq('rol', 'barbero').maybeSingle();
  if (!m) volver(RUTA, 'error', 'No puedes editar a esa persona');
  // El nombre que ve el cliente es de esta barbería. Correo, celular y nombre de la cuenta son de la persona:
  // si trabaja también en otra barbería, solo los cambia ella.
  const { count } = await db.from('equipo').select('id', { count: 'exact', head: true }).eq('usuario_id', m.usuario_id);
  let fallo;
  try {
    if (count === 1) {
      const { data: actual } = await db.auth.admin.getUserById(m.usuario_id);
      if (actual?.user?.email?.toLowerCase() !== d.correo.toLowerCase()) {
        const { error } = await db.auth.admin.updateUserById(m.usuario_id, { email: d.correo, email_confirm: true });
        if (error) throw new Error(error.code === 'email_exists' ? 'Ese correo ya está registrado' : 'No se pudo cambiar el correo');
      }
      const { error } = await db.from('perfiles').update({ nombre: d.nombre, telefono }).eq('id', m.usuario_id);
      if (error) throw new Error('No se pudieron guardar los datos');
    }
    const { error } = await db.from('equipo').update({ nombre_publico: d.nombre }).eq('id', d.id).eq('barberia_id', barberiaId);
    if (error) throw new Error('No se pudo guardar el nombre');
  } catch (e) { fallo = e.message; }
  if (fallo) volver(RUTA, 'error', fallo);
  volver(RUTA, 'ok', count === 1 ? 'Datos guardados' : 'Nombre guardado. Su correo y celular solo los puede cambiar la propia persona, porque también trabaja en otra barbería');
}

/** Borra a un barbero SIN historial (por ejemplo, uno creado por error). Con historial se desactiva. */
export async function eliminarBarbero(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const d = validar(z.object({ id: z.uuid(), confirmo: z.literal('on', { error: 'Marca la casilla para confirmar' }) }), formData, RUTA);
  const db = clienteAdmin();
  const { data: usuario, error } = await db.rpc('eliminar_barbero', { p_id: d.id, p_barberia: barberiaId });
  if (error) volver(RUTA, 'error', error.code === 'P0001' ? error.message : 'No se pudo eliminar');
  // Si no pertenece a ningún otro equipo, también se borra su cuenta de acceso.
  if (usuario) await db.auth.admin.deleteUser(usuario);
  volver(RUTA, 'ok', 'Barbero eliminado');
}
