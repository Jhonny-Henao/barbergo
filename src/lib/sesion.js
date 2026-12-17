import 'server-only';
import { cache } from 'react';
import { cerrarVencidas } from './cierre.js';
import { redirect } from 'next/navigation';
import { clienteUsuario } from './supabase/server.js';
import { estadoSuscripcion } from './reglas.js';
import { fechaBogota } from './tiempo.js';

// cache(): el marco y la página comparten la misma consulta dentro de una petición.
export const sesion = cache(async () => {
  const db = await clienteUsuario();
  // getClaims valida la firma del token sin ir a Supabase cuando el proyecto usa claves asimétricas.
  const { data: claims } = await db.auth.getClaims();
  if (!claims?.claims) redirect('/login');
  const user = { id: claims.claims.sub, email: claims.claims.email };
  const [{ data: perfil }, { data: miembros }] = await Promise.all([
    db.from('perfiles').select('nombre, es_superadmin').eq('id', user.id).maybeSingle(),
    db.from('equipo').select('id, rol, atiende_clientes, barberia_id, barberias(nombre, slug, activa)')
      .eq('usuario_id', user.id).eq('activo', true),
  ]);
  return { db, user, perfil, miembro: miembros?.[0] ?? null };
});

// La suscripción se pide una sola vez por petición, aunque la usen el marco y la página.
const suscripcionDe = cache(async (db, barberiaId) => {
  const { data } = await db.from('suscripciones').select('vence_el, dias_gracia').eq('barberia_id', barberiaId).maybeSingle();
  return data;
});

export async function exigirSuperadmin() {
  const s = await sesion();
  if (!s.perfil?.es_superadmin) redirect('/panel');
  return s;
}

/** escribir=true bloquea cambios cuando la suscripción está suspendida. */
export async function exigirAdmin({ escribir = false } = {}) {
  const s = await sesion();
  if (s.miembro?.rol !== 'admin') redirect('/panel');
  const susc = await suscripcionDe(s.db, s.miembro.barberia_id);
  const estado = s.miembro.barberias.activa ? estadoSuscripcion(susc, fechaBogota()) : 'suspendida';
  if (escribir && estado === 'suspendida') redirect('/admin?error=Suscripción suspendida: el panel está en solo lectura');
  await cerrarVencidas(s.miembro.barberia_id);
  return { ...s, barberiaId: s.miembro.barberia_id, susc, estado };
}

/** escribir=true bloquea cambios cuando la barbería está suspendida (la base de datos lo vuelve a comprobar). */
export async function exigirBarbero({ escribir = false } = {}) {
  const s = await sesion();
  if (!s.miembro) redirect('/panel');
  if (escribir) {
    // El barbero no puede leer la suscripción: se lo pregunta a la base, que devuelve solo sí o no.
    const { data: operativa } = await s.db.rpc('barberia_operativa', { b: s.miembro.barberia_id });
    if (operativa !== true) redirect('/barbero?error=La barbería tiene la suscripción suspendida: no se pueden hacer cambios. Avisa al administrador');
  }
  await cerrarVencidas(s.miembro.barberia_id);
  return { ...s, barberiaId: s.miembro.barberia_id };
}
