'use server';
import { z } from 'zod';
import { sesion } from '@/lib/sesion';
import { clienteAdmin } from '@/lib/supabase/admin';
import { destinoValido } from '@/lib/push-destino';
import { enviarAviso, pushListo } from '@/lib/push';

const esquema = z.object({
  endpoint: z.string().max(1000).refine(destinoValido),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
});

export async function guardarDispositivo(suscripcion) {
  const { user } = await sesion();
  const d = esquema.safeParse(suscripcion);
  if (!d.success) return false;
  // Si el celular lo usaba otra persona, pasa a quien tiene la sesión abierta.
  const { error } = await clienteAdmin().from('dispositivos_push')
    .upsert({ usuario_id: user.id, endpoint: d.data.endpoint, claves: d.data.keys }, { onConflict: 'endpoint' });
  return !error;
}

export async function probarAviso() {
  const { user } = await sesion();
  if (!pushListo()) return 0;
  return enviarAviso(user.id, { titulo: 'BarberGo', cuerpo: 'Los avisos están funcionando', url: '/barbero' });
}
