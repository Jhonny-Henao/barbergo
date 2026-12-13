import { aInstante, diaSemana } from './tiempo.js';

/**
 * Horas libres de UN barbero en UNA fecha.
 * horarios: [{dia_semana, desde, hasta}]  ocupados: [{inicio, fin}] (citas y bloqueos)
 */
export function horasLibres({ fecha, duracion, horarios, ocupados, ahora = new Date(), anticipacionMin = 60, paso = 20 }) {
  const minimo = ahora.getTime() + anticipacionMin * 60000;
  const rangos = ocupados.map((o) => [new Date(o.inicio).getTime(), new Date(o.fin).getTime()]);
  const libres = new Set();
  for (const h of horarios.filter((x) => x.dia_semana === diaSemana(fecha))) {
    const cierre = aInstante(fecha, h.hasta).getTime();
    for (let t = aInstante(fecha, h.desde).getTime(); t + duracion * 60000 <= cierre; t += paso * 60000) {
      const fin = t + duracion * 60000;
      if (t >= minimo && !rangos.some(([a, b]) => t < b && fin > a)) libres.add(t);
    }
  }
  return [...libres].sort((a, b) => a - b).map((t) => new Date(t));
}
