// La dirección del dispositivo la envía el navegador: solo se aceptan los servicios de avisos conocidos.
const SERVICIOS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

export function destinoValido(direccion) {
  try {
    const u = new URL(direccion);
    return u.protocol === 'https:' && !u.port && SERVICIOS.test(u.hostname);
  } catch { return false; }
}
