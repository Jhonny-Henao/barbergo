'use server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { clienteAdmin } from '@/lib/supabase/admin';
import { HORAS_PARA_CANCELAR } from '@/lib/reglas';

export async function cancelar(formData) {
  const token = z.uuid().safeParse(formData.get('token'));
  if (!token.success) redirect('/');
  const limite = new Date(Date.now() + HORAS_PARA_CANCELAR * 3600000).toISOString();
  const { data } = await clienteAdmin().from('citas').update({ estado: 'cancelada' })
    .eq('token_gestion', token.data).eq('estado', 'confirmada').gt('inicio', limite).select('id');
  redirect(`/cita/${token.data}${data?.length ? '' : '?error=1'}`);
}
