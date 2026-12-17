export const MAX_CITAS_ACTIVAS = 2;
export const DIAS_MAXIMOS = 30;
// El cliente puede cambiar o cancelar su cita en línea hasta el momento en que empieza (0 horas de anticipación).
export const HORAS_PARA_CANCELAR = 0;
export const citaCambiable = (c, ahora = Date.now()) =>
  c.estado === 'confirmada' && new Date(c.inicio).getTime() > ahora + HORAS_PARA_CANCELAR * 3600000;

/** Precio de un servicio para un barbero: el propio si lo tiene, si no el general. cruce = fila de equipo_servicios. */
export const precioEfectivo = (servicio, cruce) => cruce?.precio ?? servicio.precio;

/** Días que faltan para el vencimiento (negativo si ya venció). Fechas 'YYYY-MM-DD'. */
export const diasParaVencer = (susc, hoy) => (susc ? Math.round((Date.parse(susc.vence_el) - Date.parse(hoy)) / 86400000) : null);

/** Devuelve 'activa' | 'por_vencer' | 'en_gracia' | 'suspendida'. Fechas 'YYYY-MM-DD'. */
export function estadoSuscripcion(susc, hoy) {
  if (!susc) return 'suspendida';
  const dias = Math.round((Date.parse(susc.vence_el) - Date.parse(hoy)) / 86400000);
  if (dias > 7) return 'activa';
  if (dias >= 0) return 'por_vencer';
  return -dias <= susc.dias_gracia ? 'en_gracia' : 'suspendida';
}

/** Celular colombiano a formato +57XXXXXXXXXX, o null si no es válido. */
export function normalizarCelular(valor) {
  const n = String(valor ?? '').replace(/\D/g, '');
  if (/^3\d{9}$/.test(n)) return `+57${n}`;
  if (/^573\d{9}$/.test(n)) return `+${n}`;
  return null;
}

export const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CO');
export const comision = (cita) => Math.round((cita.precio * cita.comision_pct) / 100);
export const ganancia = (cita) => comision(cita) + (cita.propina ?? 0);

/** ¿Esta persona del equipo atiende clientes? (los barberos, y el admin cuando también corta). */
export const cuentaComoBarbero = (m) => m.rol === 'barbero' || m.atiende_clientes === true;

/** Barberos por barbería: { total, activos }. */
export function contarBarberos(filas) {
  const por = new Map();
  for (const m of filas ?? []) {
    if (!cuentaComoBarbero(m)) continue;
    const c = por.get(m.barberia_id) ?? { total: 0, activos: 0 };
    c.total += 1; if (m.activo) c.activos += 1;
    por.set(m.barberia_id, c);
  }
  return por;
}
