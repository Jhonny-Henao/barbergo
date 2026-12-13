'use server';
import { redirect } from 'next/navigation';
import { clienteUsuario } from '@/lib/supabase/server';

export async function entrar(formData) {
  const db = await clienteUsuario();
  const { error } = await db.auth.signInWithPassword({
    email: String(formData.get('correo')), password: String(formData.get('clave')),
  });
  if (error) redirect('/login?error=Correo o contraseña incorrectos');
  redirect('/panel');
}

export async function salir() {
  const db = await clienteUsuario();
  await db.auth.signOut();
  redirect('/login');
}
