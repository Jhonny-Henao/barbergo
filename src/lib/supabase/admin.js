import 'server-only';
import { createClient } from '@supabase/supabase-js';

/** Clave secreta: se SALTA la seguridad por filas. Valida permisos antes de usarlo. */
export function clienteAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Crea usuario de acceso + perfil. Devuelve su id o lanza un error legible. */
export async function crearUsuario({ correo, clave, nombre }) {
  const db = clienteAdmin();
  const { data, error } = await db.auth.admin.createUser({ email: correo, password: clave, email_confirm: true });
  if (error) throw new Error(error.code === 'email_exists' ? 'Ese correo ya está registrado' : 'No se pudo crear el usuario');
  const { error: e2 } = await db.from('perfiles').insert({ id: data.user.id, nombre });
  if (e2) { await db.auth.admin.deleteUser(data.user.id); throw new Error('No se pudo crear el perfil'); }
  return data.user.id;
}
