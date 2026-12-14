'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { exigirSuperadmin } from '@/lib/sesion';
import { clienteAdmin, crearUsuario } from '@/lib/supabase/admin';
import { volver, validar } from '@/lib/mensajes';
import { normalizarCelular } from '@/lib/reglas';
import { fechaBogota, sumarDias, esFecha } from '@/lib/tiempo';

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
  await clienteAdmin().from('barberias').update({ activa: formData.get('activa') === 'true' }).eq('id', String(formData.get('id')));
  revalidatePath('/super');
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
