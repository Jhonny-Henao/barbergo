import 'server-only';
import { cache } from 'react';
import { clienteAdmin } from './supabase/admin.js';

/**
 * Cobra solas las citas que ya terminaron. Una vez por petición.
 * Si falla (por ejemplo, falta la migración 004) solo deja el error en el registro: la página sigue funcionando.
 */
export const cerrarVencidas = cache(async (barberiaId) => {
  const { error } = await clienteAdmin().rpc('cerrar_vencidas', { p_barberia: barberiaId });
  if (error) console.error('Cobro automático (¿falta la migración 004?)', error.message);
});
