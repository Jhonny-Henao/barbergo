import { createClient } from '@supabase/supabase-js';

const { SUPER_CORREO: email, SUPER_CLAVE: password, SUPER_NOMBRE: nombre = 'Admin',
  NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!email || !password || password.length < 12 || !url || !key) {
  console.error('Falta configuración: revisa .env.local y define SUPER_CORREO y SUPER_CLAVE (mínimo 12 caracteres).');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) { console.error('Error:', error.message); process.exit(1); }
const { error: e2 } = await db.from('perfiles').insert({ id: data.user.id, nombre, es_superadmin: true });
if (e2) { console.error('Error al crear el perfil:', e2.message); process.exit(1); }
console.log('Superadmin creado:', email);
