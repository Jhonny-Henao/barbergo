import 'server-only';
import { redirect } from 'next/navigation';
import { clienteUsuario } from './supabase/server.js';
import { estadoSuscripcion } from './reglas.js';
import { fechaBogota } from './tiempo.js';

export async function sesion() {
  const db = await clienteUsuario();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/login');
  const [{ data: perfil }, { data: miembros }] = await Promise.all([
    db.from('perfiles').select('nombre, es_superadmin').eq('id', user.id).maybeSingle(),
    db.from('equipo').select('id, rol, atiende_clientes, barberia_id, barberias(nombre, slug, activa)')
      .eq('usuario_id', user.id).eq('activo', true),
  ]);
  return { db, user, perfil, miembro: miembros?.[0] ?? null };
}

export async function exigirSuperadmin() {
  const s = await sesion();
  if (!s.perfil?.es_superadmin) redirect('/panel');
  return s;
}

/** escribir=true bloquea cambios cuando la suscripción está suspendida. */
export async function exigirAdmin({ escribir = false } = {}) {
  const s = await sesion();
  if (s.miembro?.rol !== 'admin') redirect('/panel');
  const { data: susc } = await s.db.from('suscripciones').select('vence_el, dias_gracia')
    .eq('barberia_id', s.miembro.barberia_id).maybeSingle();
  const estado = s.miembro.barberias.activa ? estadoSuscripcion(susc, fechaBogota()) : 'suspendida';
  if (escribir && estado === 'suspendida') redirect('/admin?error=Suscripción suspendida: el panel está en solo lectura');
  return { ...s, barberiaId: s.miembro.barberia_id, susc, estado };
}

export async function exigirBarbero() {
  const s = await sesion();
  if (!s.miembro) redirect('/panel');
  return { ...s, barberiaId: s.miembro.barberia_id };
}
