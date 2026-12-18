'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { clienteUsuario } from '@/lib/supabase/server';
import { COOKIE_ACTIVIDAD, MENSAJE_INACTIVIDAD, limiteInactividadMs, opcionesMarca } from '@/lib/inactividad';

export async function entrar(formData) {
  const db = await clienteUsuario();
  const { error } = await db.auth.signInWithPassword({
    email: String(formData.get('correo')), password: String(formData.get('clave')),
  });
  if (error) redirect('/login?error=Correo o contraseña incorrectos');
  // Solo si el cierre por inactividad está encendido: la hora de ingreso cuenta como primera actividad.
  if (limiteInactividadMs(process.env.INACTIVIDAD_HORAS)) (await cookies()).set(COOKIE_ACTIVIDAD, String(Date.now()), opcionesMarca(process.env.NODE_ENV === 'production'));
  redirect('/panel');
}

export async function salir() {
  const db = await clienteUsuario();
  await db.auth.signOut();
  (await cookies()).delete(COOKIE_ACTIVIDAD);
  redirect('/login');
}

/** La llama el navegador cuando la persona lleva 1 hora sin tocar nada. */
export async function salirPorInactividad() {
  const db = await clienteUsuario();
  await db.auth.signOut({ scope: 'local' });
  (await cookies()).delete(COOKIE_ACTIVIDAD);
  redirect(`/login?error=${encodeURIComponent(MENSAJE_INACTIVIDAD)}`);
}
