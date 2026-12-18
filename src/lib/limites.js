// Reglas contra abuso en las reservas públicas. Son datos puros para poder probarlas sin base de datos.
// Principio: se limita el abuso, no el compartir una red. Una familia, una universidad o una empresa
// comparten la misma IP, así que la IP sola nunca debe bloquear a clientes reales.

/** Con IPv6 una persona puede cambiar de dirección dentro de su bloque; se agrupa por el prefijo (/64). */
export function prefijoIp(ip) {
  const texto = String(ip ?? '').trim();
  if (!texto.includes(':') || texto.startsWith('::ffff:')) return texto.replace(/^::ffff:/, '') || 'sin-ip';
  const grupos = texto.split(':');
  return grupos.slice(0, 4).join(':');
}

/**
 * Lista de límites a revisar: [clave, máximo, minutos, mensaje].
 * - Por barbería: lo que pasa en una barbería no afecta las reservas de otra.
 * - Con verificación de robots (Turnstile) superada, el tope de la red es más amplio.
 * - Tope global por red mucho más alto: solo frena a un robot que recorre muchas barberías.
 * - El celular se limita por barbería: probar con otros nombres u otros celulares no cuenta contra el mismo número.
 */
export function limitesReserva({ barberiaId, ip, celular, verificado }) {
  const red = prefijoIp(ip);
  return [
    [`red:${barberiaId}:${red}`, verificado ? 60 : 30, 60, 'Hay muchas reservas desde esta red en este momento. Espera unos minutos o llama a la barbería'],
    [`red:${red}`, 300, 60, 'Hay demasiada actividad desde esta red. Espera un rato e intenta de nuevo'],
    [`cel:${barberiaId}:${celular}`, 10, 1440, 'Este celular ya hizo muchos intentos hoy. Llama a la barbería para agendar'],
  ];
}
