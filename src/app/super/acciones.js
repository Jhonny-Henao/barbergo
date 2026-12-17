'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { exigirSuperadmin } from '@/lib/sesion';
import { clienteAdmin, crearUsuario } from '@/lib/supabase/admin';
import { volver, validar } from '@/lib/mensajes';
import { normalizarCelular } from '@/lib/reglas';
import { fechaBogota, sumarDias, esFecha } from '@/lib/tiempo';
import { enviarAviso, pushListo } from '@/lib/push';
import { avisoVencimiento } from '@/lib/vencimiento';
import { diasParaVencer } from '@/lib/reglas';

const nueva = z.object({
  nombre: z.string().trim().min(2, 'Falta el nombre de la barbería'),
  slug: z.string().trim().regex(/^[a-z0-9-]{3,40}$/, 'El link solo admite minúsculas, números y guiones (3 a 40)'),
  whatsapp: z.string().refine(normalizarCelular, 'WhatsApp no válido'),
  admin: z.string().trim().min(2, 'Falta el nombre del admin'),
  correo: z.email('Correo no válido'),
  clave: z.string().min(10, 'La contraseña debe tener 10 caracteres o más'),
  precio: z.coerce.number().int().min(0),
  vence: z.string().refine(esFecha, 'Fecha no válida'),
});

export async function crearBarberia(formData) {
  await exigirSuperadmin();
  const d = validar(nueva, formData, '/super');
  const db = clienteAdmin();
  const { data: b, error } = await db.from('barberias')
    .insert({ nombre: d.nombre, slug: d.slug, whatsapp: normalizarCelular(d.whatsapp) }).select('id').single();
  if (error) volver('/super', 'error', error.code === '23505' ? 'Ese link ya existe' : 'No se pudo crear la barbería');

  let fallo;
  try {
    const usuario_id = await crearUsuario({ correo: d.correo, clave: d.clave, nombre: d.admin });
    const r1 = await db.from('equipo').insert({
      barberia_id: b.id, usuario_id, rol: 'admin', nombre_publico: d.admin,
      atiende_clientes: formData.get('atiende') === 'on',
    });
    const r2 = await db.from('suscripciones').insert({ barberia_id: b.id, plan: 'Barbería', precio_mensual: d.precio, vence_el: d.vence });
    if (r1.error || r2.error) fallo = 'La barbería quedó incompleta; revísala en Supabase';
  } catch (e) {
    await db.from('barberias').delete().eq('id', b.id);
    fallo = e.message;
  }
  if (fallo) volver('/super', 'error', fallo);
  volver('/super', 'ok', 'Barbería creada');
}

export async function registrarPago(formData) {
  const { user } = await exigirSuperadmin();
  const d = validar(z.object({
    barberia_id: z.uuid(), meses: z.coerce.number().int().min(1).max(12),
    monto: z.coerce.number().int().positive('Monto no válido'),
    metodo: z.enum(['nequi', 'efectivo', 'transferencia', 'daviplata']),
  }), formData, '/super');
  const db = clienteAdmin();
  const { data: s } = await db.from('suscripciones').select('vence_el').eq('barberia_id', d.barberia_id).single();
  if (!s) volver('/super', 'error', 'La barbería no tiene suscripción');
  const hoy = fechaBogota();
  const desde = s.vence_el > hoy ? s.vence_el : hoy;
  const pago = await db.from('pagos_suscripcion').insert({ ...d, registrado_por: user.id });
  if (pago.error) volver('/super', 'error', 'No se pudo registrar el pago');
  // Un mes = 30 días.
  await db.from('suscripciones').update({ vence_el: sumarDias(desde, 30 * d.meses) }).eq('barberia_id', d.barberia_id);
  volver('/super', 'ok', 'Pago registrado');
}

export async function cambiarEstadoBarberia(formData) {
  await exigirSuperadmin();
  const id = z.uuid().safeParse(formData.get('id'));
  if (!id.success) volver('/super', 'error', 'Barbería no válida');
  const { error } = await clienteAdmin().from('barberias').update({ activa: formData.get('activa') === 'true' }).eq('id', id.data);
  revalidatePath('/super', 'layout');
  if (error) volver('/super', 'error', 'No se pudo cambiar el estado');
}

export async function restablecerClaveAdmin(formData) {
  await exigirSuperadmin();
  const d = validar(z.object({ barberia_id: z.uuid(), clave: z.string().min(10, 'La contraseña debe tener 10 caracteres o más') }), formData, '/super');
  const db = clienteAdmin();
  const { data } = await db.from('equipo').select('usuario_id, perfiles(es_superadmin)')
    .eq('barberia_id', d.barberia_id).eq('rol', 'admin').limit(1).maybeSingle();
  if (!data || data.perfiles?.es_superadmin) volver('/super', 'error', 'Esa barbería no tiene un admin al que cambiarle la contraseña');
  const { error } = await db.auth.admin.updateUserById(data.usuario_id, { password: d.clave });
  volver('/super', error ? 'error' : 'ok', error ? 'No se pudo cambiar' : 'Contraseña del admin cambiada. Entrégasela en privado');
}

// ───────── Detalle de una barbería ─────────
const ruta = (id) => `/super/${id}`;
const idDe = (formData) => { const r = z.uuid().safeParse(formData.get('id')); if (!r.success) volver('/super', 'error', 'Barbería no válida'); return r.data; };

export async function editarBarberia(formData) {
  await exigirSuperadmin();
  const id = idDe(formData);
  const d = validar(z.object({
    nombre: z.string().trim().min(2, 'Falta el nombre'),
    slug: z.string().trim().regex(/^[a-z0-9-]{3,40}$/, 'El link solo admite minúsculas, números y guiones (3 a 40)'),
    whatsapp: z.string().refine(normalizarCelular, 'WhatsApp no válido'),
    direccion: z.string().trim().max(120).optional(),
    ciudad: z.string().trim().max(60).optional(),
  }), formData, ruta(id));
  const { error } = await clienteAdmin().from('barberias').update({
    nombre: d.nombre, slug: d.slug, whatsapp: normalizarCelular(d.whatsapp),
    direccion: d.direccion || null, ciudad: d.ciudad || null,
  }).eq('id', id);
  if (error) volver(ruta(id), 'error', error.code === '23505' ? 'Ese link ya lo usa otra barbería' : 'No se pudo guardar');
  revalidatePath('/super');
  volver(ruta(id), 'ok', 'Datos guardados');
}

export async function editarSuscripcion(formData) {
  await exigirSuperadmin();
  const id = idDe(formData);
  const d = validar(z.object({
    plan: z.string().trim().min(2, 'Falta el nombre del plan').max(40),
    precio_mensual: z.coerce.number().int().min(0, 'Precio no válido'),
    vence_el: z.string().refine(esFecha, 'Fecha no válida'),
    dias_gracia: z.coerce.number().int().min(0).max(15, 'Los días de gracia van de 0 a 15'),
  }), formData, ruta(id));
  const { error } = await clienteAdmin().from('suscripciones').update(d).eq('barberia_id', id);
  if (error) volver(ruta(id), 'error', 'No se pudo guardar la suscripción');
  revalidatePath('/super');
  volver(ruta(id), 'ok', 'Suscripción actualizada');
}

/** Aviso manual al celular de los admins de la barbería (el automático lo envía el cron cada mañana). */
export async function enviarRecordatorio(formData) {
  await exigirSuperadmin();
  const id = idDe(formData);
  const destino = formData.get('origen') === 'lista' ? '/super' : ruta(id);   // desde "Por cobrar" vuelve a la lista
  if (!pushListo()) volver(destino, 'error', 'Faltan las llaves de avisos (VAPID) en el servidor');
  const db = clienteAdmin();
  const [{ data: s }, { data: admins }] = await Promise.all([
    db.from('suscripciones').select('vence_el').eq('barberia_id', id).maybeSingle(),
    db.from('equipo').select('usuario_id').eq('barberia_id', id).eq('rol', 'admin').eq('activo', true),
  ]);
  if (!s) volver(destino, 'error', 'La barbería no tiene suscripción');
  const dias = diasParaVencer(s, fechaBogota());
  const aviso = dias < 0
    ? { titulo: 'Tu suscripción está vencida', cuerpo: 'Renueva tu suscripción de BarberGo para seguir usando el panel.', url: '/admin' }
    : avisoVencimiento(dias, s.vence_el);
  const enviados = (await Promise.all((admins ?? []).map((a) => enviarAviso(a.usuario_id, aviso)))).reduce((t, n) => t + n, 0);
  if (!enviados) volver(destino, 'error', 'El admin no tiene avisos activados en ningún celular. Escríbele por WhatsApp');
  volver(destino, 'ok', `Aviso enviado a ${enviados} dispositivo${enviados === 1 ? '' : 's'}`);
}

export async function eliminarBarberia(formData) {
  await exigirSuperadmin();
  const id = idDe(formData);
  const db = clienteAdmin();
  const { data: b } = await db.from('barberias').select('slug, activa').eq('id', id).maybeSingle();
  if (!b) volver('/super', 'error', 'La barbería ya no existe');
  if (b.activa) volver(ruta(id), 'error', 'Primero desactiva la barbería');
  if (String(formData.get('confirmar') ?? '').trim() !== b.slug) volver(ruta(id), 'error', 'Escribe el link exacto de la barbería para confirmar');

  // Anotamos a las personas del equipo antes de borrar, para limpiar luego sus accesos.
  const { data: equipo } = await db.from('equipo').select('usuario_id').eq('barberia_id', id);
  const usuarios = [...new Set((equipo ?? []).map((m) => m.usuario_id))];

  const { error } = await db.rpc('eliminar_barberia', { p_id: id });
  if (error) volver(ruta(id), 'error', 'No se pudo eliminar. No se borró nada');

  // Lo que sigue es limpieza: si algo falla aquí, la barbería ya no existe y no se debe fallar al usuario.
  try {
    for (const u of usuarios) {
      const [{ data: p }, { count }] = await Promise.all([
        db.from('perfiles').select('es_superadmin').eq('id', u).maybeSingle(),
        db.from('equipo').select('id', { count: 'exact', head: true }).eq('usuario_id', u),
      ]);
      if (!p?.es_superadmin && !count) await db.auth.admin.deleteUser(u);
    }
    const { data: archivos } = await db.storage.from('fotos').list(id, { limit: 1000 });
    if (archivos?.length) await db.storage.from('fotos').remove(archivos.map((a) => `${id}/${a.name}`));
  } catch (e) { console.error('Limpieza tras eliminar barbería', e.message); }

  revalidatePath('/super');
  volver('/super', 'ok', `Barbería "${b.slug}" eliminada con todos sus datos`);
}
