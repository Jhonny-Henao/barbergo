// MVP: solo Colombia (UTC-5, sin horario de verano).
export const OFFSET = '-05:00';
const DESFASE = 5 * 60 * 60 * 1000;

export const fechaBogota = (d = new Date()) => new Date(d.getTime() - DESFASE).toISOString().slice(0, 10);
export const aInstante = (fecha, hora) => new Date(`${fecha}T${hora.slice(0, 5)}:00${OFFSET}`);
export const sumarDias = (fecha, n) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const diaSemana = (fecha) => new Date(`${fecha}T12:00:00Z`).getUTCDay(); // 0 = domingo
export const esFecha = (f) => /^\d{4}-\d{2}-\d{2}$/.test(f ?? '') && !Number.isNaN(Date.parse(f)) && sumarDias(f, 0) === f;
const fmt = (opciones) => new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', ...opciones });
export const hora = (d) => fmt({ hour: 'numeric', minute: '2-digit' }).format(new Date(d));
export const diaCorto = (fecha) => fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(aInstante(fecha, '12:00'));

/** Los últimos n meses, del más antiguo al actual: [{ clave: 'YYYY-MM', nombre: 'ene' }] */
export function ultimosMeses(n, hoy = fechaBogota()) {
  const [a, m] = hoy.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(a, m - n + i, 1, 12));
    return { clave: d.toISOString().slice(0, 7), nombre: new Intl.DateTimeFormat('es-CO', { month: 'short', timeZone: 'UTC' }).format(d) };
  });
}
