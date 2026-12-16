import 'server-only';
import { cache } from 'react';
import { clienteAdmin } from './supabase/admin.js';

const CADA_MS = 60_000;
const ultimo = new Map();   // barbería → última vez que se cerró (en memoria de este servidor)

/**
 * Cobra solas las citas que ya terminaron. Una vez por petición y, además, como máximo una vez por minuto por barbería:
 * una cita que termina puede tardar hasta un minuto en pasar a "cobrada". Al liquidar, la base siempre cierra primero.
 * Si falla (por ejemplo, falta la migración 004) solo deja el error en el registro: la página sigue funcionando.
 */
export const cerrarVencidas = cache(async (barberiaId) => {
  const ahora = Date.now();
  if (ahora - (ultimo.get(barberiaId) ?? 0) < CADA_MS) return;
  ultimo.set(barberiaId, ahora);
  const { error } = await clienteAdmin().rpc('cerrar_vencidas', { p_barberia: barberiaId });
  if (error) { ultimo.delete(barberiaId); console.error('Cobro automático (¿falta la migración 004?)', error.message); }
});
