import { aInstante, diaSemana } from './tiempo.js';

const CINCO_MIN = 5 * 60000;

/**
 * Horas libres de UN barbero en UNA fecha.
 * Las horas van una detrás de otra según lo que dura el servicio (30 min: 8:00, 8:30…; 60 min: 8:00, 9:00…)
 * y vuelven a arrancar justo cuando termina una cita o un bloqueo, para no dejar huecos muertos.
 * horarios: [{dia_semana, desde, hasta}]  ocupados: [{inicio, fin}] (citas y bloqueos)
 */
export function horasLibres({ fecha, duracion, horarios, ocupados, ahora = new Date(), anticipacionMin = 60 }) {
  const minimo = ahora.getTime() + anticipacionMin * 60000;
  const largo = duracion * 60000;
  const rangos = ocupados.map((o) => [new Date(o.inicio).getTime(), new Date(o.fin).getTime()]).sort((a, b) => a[0] - b[0]);
  const libres = new Set();

  for (const h of horarios.filter((x) => x.dia_semana === diaSemana(fecha))) {
    const cierre = aInstante(fecha, h.hasta).getTime();
    let desde = aInstante(fecha, h.desde).getTime();
    const huecos = [];
    for (const [a, b] of rangos) {
      if (b <= desde || a >= cierre) continue;
      if (a > desde) huecos.push([desde, a]);
      desde = b;
    }
    if (desde < cierre) huecos.push([desde, cierre]);

    for (const [a, b] of huecos) {
      // Un cliente sin cita puede terminar a las 10:37: se sigue desde las 10:40.
      for (let t = Math.ceil(a / CINCO_MIN) * CINCO_MIN; t + largo <= b; t += largo) {
        if (t >= minimo) libres.add(t);
      }
    }
  }
  return [...libres].sort((a, b) => a - b).map((t) => new Date(t));
}
