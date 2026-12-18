import { aInstante, sumarDias, esFecha } from './tiempo.js';

const COLUMNAS = 'id, equipo_id, inicio, estado, precio, comision_pct, propina, pago, cobro_auto, liquidacion_id, clientes(nombre, telefono), servicios(nombre), equipo(nombre_publico)';

/** Citas de un día. RLS limita al barbero a las suyas. */
export async function citasDelDia(db, barberiaId, fecha, equipoId) {
  let q = db.from('citas')
    .select(COLUMNAS)
    .eq('barberia_id', barberiaId)
    .gte('inicio', aInstante(fecha, '00:00').toISOString())
    .lt('inicio', aInstante(sumarDias(fecha, 1), '00:00').toISOString())
    .order('inicio');
  if (equipoId) q = q.eq('equipo_id', equipoId);
  const { data, error } = await q;
  if (error) throw new Error('No se pudo cargar la agenda');
  return data;
}

// ───────── Lista general de citas con filtros y paginación (panel del admin) ─────────
export const VISTAS = ['dia', 'barbero', 'todas'];
export const ESTADOS = ['confirmada', 'en_curso', 'completada', 'cancelada', 'no_asistio'];
export const POR_PAGINA = [20, 50];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lee y limpia los filtros que vienen en la dirección. Todo lo raro se descarta. */
export function leerFiltros(p = {}, hoy) {
  const uno = (v) => (Array.isArray(v) ? v[0] : v);
  const desde = esFecha(uno(p.desde)) ? uno(p.desde) : '';
  const hasta = esFecha(uno(p.hasta)) ? uno(p.hasta) : '';
  const [d, h] = desde && hasta && desde > hasta ? [hasta, desde] : [desde, hasta];
  return {
    vista: VISTAS.includes(uno(p.vista)) ? uno(p.vista) : 'dia',
    fecha: esFecha(uno(p.fecha)) ? uno(p.fecha) : hoy,
    dia: esFecha(uno(p.dia)) ? uno(p.dia) : '',          // solo en la vista por barbero: vacío = todas sus fechas
    barbero: UUID.test(uno(p.barbero) ?? '') ? uno(p.barbero) : '',
    estado: ESTADOS.includes(uno(p.estado)) ? uno(p.estado) : '',
    desde: d, hasta: h,
    por: POR_PAGINA.includes(Number(uno(p.por))) ? Number(uno(p.por)) : POR_PAGINA[0],
    pagina: Math.min(10000, Math.max(1, parseInt(uno(p.pagina), 10) || 1)),
  };
}

export const totalPaginas = (total, por) => Math.max(1, Math.ceil((total ?? 0) / por));

/** Dirección de la lista con los filtros actuales y los cambios indicados. Omite lo que es valor por defecto. */
export function urlCitas(filtros, cambios = {}) {
  const f = { ...filtros, ...cambios };
  const q = new URLSearchParams();
  if (f.vista === 'todas') {
    q.set('vista', 'todas');
    for (const k of ['barbero', 'estado', 'desde', 'hasta']) if (f[k]) q.set(k, f[k]);
    if (f.por !== POR_PAGINA[0]) q.set('por', f.por);
    if (f.pagina > 1) q.set('pagina', f.pagina);
  } else if (f.vista === 'barbero') {
    q.set('vista', 'barbero');
    if (f.barbero) q.set('barbero', f.barbero);
    if (f.dia) q.set('dia', f.dia);
    if (f.por !== POR_PAGINA[0]) q.set('por', f.por);
    if (f.pagina > 1) q.set('pagina', f.pagina);
  } else {
    q.set('fecha', f.fecha);                       // por día: todo el equipo, sin filtro de barbero
    if (f.por !== POR_PAGINA[0]) q.set('por', f.por);
    if (f.pagina > 1) q.set('pagina', f.pagina);
  }
  const texto = q.toString();
  return `/admin/citas${texto ? `?${texto}` : ''}`;
}

/** Una página de citas de toda la barbería, de la más reciente a la más antigua. Nunca trae más de `por` filas. */
export async function citasPagina(db, barberiaId, f) {
  const armar = (pagina) => {
    let q = db.from('citas').select(COLUMNAS, { count: 'exact' }).eq('barberia_id', barberiaId)
      .order('inicio', { ascending: f.orden === 'asc' }).order('id');   // por defecto de la más reciente a la más antigua; "Por día" va de la primera hora a la última
    if (f.barbero) q = q.eq('equipo_id', f.barbero);
    if (f.estado) q = q.eq('estado', f.estado);
    if (f.desde) q = q.gte('inicio', aInstante(f.desde, '00:00').toISOString());
    if (f.hasta) q = q.lt('inicio', aInstante(sumarDias(f.hasta, 1), '00:00').toISOString());
    const a = (pagina - 1) * f.por;
    return q.range(a, a + f.por - 1);
  };
  let pagina = f.pagina;
  let { data, count, error } = await armar(pagina);
  if (error) throw new Error('No se pudieron cargar las citas');
  const paginas = totalPaginas(count, f.por);
  if (!data.length && count > 0 && pagina > paginas) {   // pidió una página que ya no existe: va a la última
    pagina = paginas;
    ({ data, error } = await armar(pagina));
    if (error) throw new Error('No se pudieron cargar las citas');
  }
  return { citas: data, total: count ?? 0, pagina, paginas };
}

/** Números a mostrar: la primera, la última y las vecinas de la actual; los saltos van como null (…). */
export function numerosDePagina(pagina, paginas) {
  const quiero = new Set([1, paginas, pagina - 1, pagina, pagina + 1]);
  const lista = [...quiero].filter((n) => n >= 1 && n <= paginas).sort((a, b) => a - b);
  const salida = [];
  lista.forEach((n, i) => { if (i && n - lista[i - 1] > 1) salida.push(null); salida.push(n); });
  return salida;
}
