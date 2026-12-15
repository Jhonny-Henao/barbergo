// Agrupa las horas libres por día para la página pública (puro, sin base de datos).
import { horasLibres } from './disponibilidad.js';
import { aInstante, fechaBogota, sumarDias, hora } from './tiempo.js';

const formato = (opciones) => new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', ...opciones });
const corto = (d, o) => formato(o).format(d).replace('.', '');

export const franjaDe = (instante) => {
  const h = (new Date(instante).getUTCHours() + 19) % 24; // hora de Colombia
  return h < 12 ? 'Mañana' : h < 18 ? 'Tarde' : 'Noche';
};

/** Todos los días desde hoy, cada uno con sus horas libres (vacío = sin cupo). */
export function armarDias({ duracion, horarios, ocupados, total, ahora = new Date() }) {
  const hoy = fechaBogota(ahora);
  return Array.from({ length: total }, (_, i) => {
    const fecha = sumarDias(hoy, i);
    const medio = aInstante(fecha, '12:00');
    return {
      fecha,
      semana: i === 0 ? 'Hoy' : corto(medio, { weekday: 'short' }),
      dia: Number(fecha.slice(8)),
      mes: corto(medio, { month: 'long' }),
      horas: horasLibres({ fecha, duracion, horarios, ocupados, ahora })
        .map((d) => ({ iso: d.toISOString(), texto: hora(d), franja: franjaDe(d) })),
    };
  });
}
