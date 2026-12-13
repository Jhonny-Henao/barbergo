'use server';
import { createClient } from '@supabase/supabase-js';
import { sesion } from '@/lib/sesion';
import { volver } from '@/lib/mensajes';

export async function cambiarClave(formData) {
  const { db, user } = await sesion();
  const actual = String(formData.get('actual'));
  const nueva = String(formData.get('nueva'));
  if (nueva.length < 10) volver('/cuenta', 'error', 'La contraseña nueva debe tener 10 caracteres o más');
  if (nueva !== String(formData.get('repetir'))) volver('/cuenta', 'error', 'Las contraseñas nuevas no coinciden');
  // Cliente aparte, sin cookies, solo para comprobar la contraseña actual.
  const prueba = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: mala } = await prueba.auth.signInWithPassword({ email: user.email, password: actual });
  if (mala) volver('/cuenta', 'error', 'La contraseña actual no es correcta');
  const { error } = await db.auth.updateUser({ password: nueva });
  volver('/cuenta', error ? 'error' : 'ok', error ? 'No se pudo cambiar la contraseña' : 'Contraseña cambiada');
}
