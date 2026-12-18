import test from 'node:test';
import assert from 'node:assert/strict';
import { horasLibres } from '../src/lib/disponibilidad.js';
import { estadoSuscripcion, normalizarCelular, ganancia } from '../src/lib/reglas.js';
import { aInstante, diaSemana, esFecha, fechaBogota } from '../src/lib/tiempo.js';

const fecha = '2027-01-05';
const horarios = [{ dia_semana: diaSemana(fecha), desde: '09:00:00', hasta: '11:00:00' }];
const base = { fecha, duracion: 40, horarios, ocupados: [], ahora: aInstante('2027-01-04', '08:00') };
const horas = (r) => r.map((d) => d.toISOString().slice(11, 16));

test('genera horas dentro del horario (UTC = Colombia + 5)', () => {
  assert.deepEqual(horas(horasLibres(base)), ['14:00', '14:40', '15:20']);
});
test('no ofrece horas que se cruzan con una cita', () => {
  const ocupados = [{ inicio: aInstante(fecha, '09:40'), fin: aInstante(fecha, '10:20') }];
  assert.deepEqual(horas(horasLibres({ ...base, ocupados })), ['14:00', '15:20']);
});
test('respeta 1 hora de anticipación', () => {
  assert.deepEqual(horas(horasLibres({ ...base, ahora: aInstante(fecha, '09:05') })), ['15:20']);
});
test('día sin horario no tiene horas', () => {
  assert.equal(horasLibres({ ...base, fecha: '2027-01-06' }).length, 0);
});
test('estados de suscripción', () => {
  const s = { vence_el: '2027-01-10', dias_gracia: 3 };
  assert.equal(estadoSuscripcion(s, '2027-01-01'), 'activa');
  assert.equal(estadoSuscripcion(s, '2027-01-10'), 'por_vencer');
  assert.equal(estadoSuscripcion(s, '2027-01-13'), 'en_gracia');
  assert.equal(estadoSuscripcion(s, '2027-01-14'), 'suspendida');
  assert.equal(estadoSuscripcion(null, '2027-01-01'), 'suspendida');
});
test('celulares, fechas y ganancia', () => {
  assert.equal(normalizarCelular('300 123 4567'), '+573001234567');
  assert.equal(normalizarCelular('+57 3001234567'), '+573001234567');
  assert.equal(normalizarCelular('12345'), null);
  assert.equal(esFecha('2027-02-30'), false);
  assert.equal(fechaBogota(new Date('2027-01-05T03:00:00Z')), '2027-01-04');
  assert.equal(ganancia({ precio: 20000, comision_pct: 50, propina: 2000 }), 12000);
});

test('el CSV no deja pasar fórmulas', async () => {
  const { aCSV } = await import('../src/lib/csv.js');
  assert.equal(aCSV([['=1+1', 'a"b', 5]]), '\uFEFF"\'=1+1";"a""b";"5"');
});

test('las horas van según la duración del servicio', () => {
  const nueve = { ...base, horarios: [{ ...horarios[0], hasta: '12:00:00' }] };
  assert.deepEqual(horas(horasLibres({ ...nueve, duracion: 30 })), ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30']);
  assert.deepEqual(horas(horasLibres({ ...nueve, duracion: 60 })), ['14:00', '14:30', '15:00', '15:30', '16:00']);   // 1 h también a y media
});
test('después de una cita se sigue desde que termina', () => {
  const ocupados = [{ inicio: aInstante(fecha, '09:00'), fin: aInstante(fecha, '09:37') }];
  assert.deepEqual(horas(horasLibres({ ...base, duracion: 30, ocupados })), ['14:40', '15:10']);
});
test('solo se aceptan servicios de avisos conocidos', async () => {
  const { destinoValido } = await import('../src/lib/push-destino.js');
  assert.ok(destinoValido('https://fcm.googleapis.com/fcm/send/abc'));
  assert.ok(destinoValido('https://web.push.apple.com/abc'));
  for (const mala of ['http://fcm.googleapis.com/x', 'https://evilfcm.googleapis.com.attacker.com/x', 'https://localhost/x', 'https://fcm.googleapis.com:8080/x', 'no-es-url']) {
    assert.ok(!destinoValido(mala), mala);
  }
});

test('agenda pública: marca los días sin cupo y agrupa por franja', async () => {
  const { armarDias } = await import('../src/lib/agenda.js');
  const dias = armarDias({ duracion: 60, horarios: [{ dia_semana: diaSemana(fecha), desde: '11:00', hasta: '20:00' }], ocupados: [], total: 3, ahora: aInstante('2027-01-04', '08:00') });
  assert.equal(dias.length, 3);
  assert.equal(dias[0].semana, 'Hoy');
  assert.equal(dias[0].horas.length, 0);
  assert.deepEqual([...new Set(dias[1].horas.map((h) => h.franja))], ['Mañana', 'Tarde', 'Noche']);
});
test('el calendario escapa comas y saltos de línea', async () => {
  const { evento } = await import('../src/lib/ics.js');
  const ics = evento({ id: '1', inicio: '2027-01-05T14:00:00Z', fin: '2027-01-05T14:30:00Z', titulo: 'a, b;c', detalle: 'x\nEND:VEVENT', lugar: 'z' });
  assert.match(ics, /SUMMARY:a\\, b\\;c/);
  assert.equal(ics.match(/^END:VEVENT/gm).length, 1);
  assert.match(ics, /DTSTART:20270105T140000Z/);
});

// ── Vencimiento de suscripciones ──
import { diasParaVencer, citaCambiable, precioEfectivo } from '../src/lib/reglas.js';
import { tipoRecordatorio, avisoVencimiento, mensajeCobro, enlaceWhatsApp } from '../src/lib/vencimiento.js';

test('días para vencer', () => {
  assert.equal(diasParaVencer({ vence_el: '2026-12-18' }, '2026-12-15'), 3);
  assert.equal(diasParaVencer({ vence_el: '2026-12-15' }, '2026-12-15'), 0);
  assert.equal(diasParaVencer({ vence_el: '2026-12-10' }, '2026-12-15'), -5);
  assert.equal(diasParaVencer(null, '2026-12-15'), null);
});

test('qué recordatorio toca', () => {
  assert.equal(tipoRecordatorio(3), 3);
  assert.equal(tipoRecordatorio(2), 3);   // si el día 3 no corrió, se envía el 2
  assert.equal(tipoRecordatorio(1), 3);
  assert.equal(tipoRecordatorio(0), 0);
  assert.equal(tipoRecordatorio(4), null);
  assert.equal(tipoRecordatorio(-1), null);
});

test('textos de vencimiento', () => {
  assert.match(avisoVencimiento(3, '2026-12-18').cuerpo, /vence en 3 días/);
  assert.match(avisoVencimiento(1, '2026-12-16').cuerpo, /vence mañana/);
  assert.equal(avisoVencimiento(0, '2026-12-15').titulo, 'Tu suscripción vence hoy');
  assert.match(mensajeCobro('El Corte', -2, '2026-12-13'), /venció hace 2 días/);
  assert.match(mensajeCobro('El Corte', 3, '2026-12-18', 'Nequi 300'), /Nequi 300/);
});

test('enlace de WhatsApp', () => {
  const u = new URL(enlaceWhatsApp('+573001234567', 'Hola & chao'));
  assert.equal(u.pathname, '/573001234567');
  assert.equal(u.searchParams.get('text'), 'Hola & chao');
});

test('el cliente puede cambiar o cancelar hasta que empieza la cita', () => {
  const ahora = Date.parse('2026-12-16T15:00:00Z');
  const c = (inicio, estado = 'confirmada') => ({ estado, inicio });
  assert.equal(citaCambiable(c('2026-12-16T15:30:00Z'), ahora), true);   // faltan 30 min: antes no dejaba
  assert.equal(citaCambiable(c('2026-12-16T15:01:00Z'), ahora), true);
  assert.equal(citaCambiable(c('2026-12-16T15:00:00Z'), ahora), false);  // ya empezó
  assert.equal(citaCambiable(c('2026-12-16T14:00:00Z'), ahora), false);
  assert.equal(citaCambiable(c('2026-12-17T10:00:00Z', 'cancelada'), ahora), false);
});

import { textoSuscripcion } from '../src/lib/vencimiento.js';
test('texto del banner de suscripción', () => {
  assert.match(textoSuscripcion('por_vencer', 3, '2026-12-18'), /vence en 3 días/);
  assert.match(textoSuscripcion('por_vencer', 0, '2026-12-15'), /vence hoy/);
  assert.match(textoSuscripcion('en_gracia', -1, '2026-12-14', 3), /2 días de gracia/);
  assert.match(textoSuscripcion('suspendida', -9, '2026-12-06'), /solo lectura/);
});

test('precio por barbero: el propio si existe, si no el general', () => {
  const corte = { precio: 25000 };
  assert.equal(precioEfectivo(corte, { precio: 35000 }), 35000);
  assert.equal(precioEfectivo(corte, { precio: null }), 25000);
  assert.equal(precioEfectivo(corte, undefined), 25000);
  assert.equal(precioEfectivo(corte, { precio: 0 }), 0); // gratis también es un precio propio
});

// ── Lista general de citas: filtros y paginación ──
import { leerFiltros, urlCitas, totalPaginas } from '../src/lib/citas.js';
import { todasLasFilas } from '../src/lib/consultas.js';

test('filtros de citas: valores raros se descartan', () => {
  const f = leerFiltros({ vista: 'todas', barbero: 'no-es-uuid', estado: 'borrar', desde: '2026-13-45', por: '9999', pagina: '-4' }, '2026-12-16');
  assert.deepEqual(f, { vista: 'todas', fecha: '2026-12-16', dia: '', barbero: '', estado: '', desde: '', hasta: '', por: 20, pagina: 1 });
});

test('filtros de citas: valores válidos y fechas invertidas', () => {
  const id = '3f2b8c1e-5a4d-4c0e-9b7a-1d2e3f4a5b6c';
  const f = leerFiltros({ vista: 'todas', barbero: id, estado: 'completada', desde: '2026-12-20', hasta: '2026-12-01', por: '50', pagina: '3' }, '2026-12-16');
  assert.equal(f.barbero, id); assert.equal(f.estado, 'completada'); assert.equal(f.por, 50); assert.equal(f.pagina, 3);
  assert.equal(f.desde, '2026-12-01'); assert.equal(f.hasta, '2026-12-20');
  assert.equal(leerFiltros({ pagina: '999999' }, '2026-12-16').pagina, 10000);
});

test('páginas y direcciones', () => {
  assert.equal(totalPaginas(0, 20), 1); assert.equal(totalPaginas(20, 20), 1); assert.equal(totalPaginas(21, 20), 2); assert.equal(totalPaginas(135, 50), 3);
  const f = leerFiltros({ vista: 'todas', estado: 'cancelada', pagina: '2' }, '2026-12-16');
  assert.equal(urlCitas(f), '/admin/citas?vista=todas&estado=cancelada&pagina=2');
  assert.equal(urlCitas(f, { pagina: 1, por: 50 }), '/admin/citas?vista=todas&estado=cancelada&por=50');
  assert.equal(urlCitas(f, { vista: 'dia', pagina: 1 }), '/admin/citas?fecha=2026-12-16');
  assert.equal(urlCitas(f, { vista: 'dia', por: 50, pagina: 3 }), '/admin/citas?fecha=2026-12-16&por=50&pagina=3');   // Por día también se pagina
  assert.equal(urlCitas(leerFiltros({}, '2026-12-16')), '/admin/citas?fecha=2026-12-16');
});

test('todasLasFilas pide por tandas hasta traer todo', async () => {
  const datos = Array.from({ length: 2503 }, (_, i) => ({ i }));
  const pedidos = [];
  const filas = await todasLasFilas(async (a, b) => { pedidos.push([a, b]); return { data: datos.slice(a, b + 1), error: null }; });
  assert.equal(filas.length, 2503); assert.equal(pedidos.length, 3); assert.deepEqual(pedidos[2], [2000, 2999]);
  assert.equal((await todasLasFilas(async () => ({ data: [], error: null }))).length, 0);
  await assert.rejects(todasLasFilas(async () => ({ data: null, error: { message: 'x' } })));
});

import { contarBarberos, cuentaComoBarbero } from '../src/lib/reglas.js';

test('vista por barbero: lee barbero y fecha opcional, y arma bien la dirección', () => {
  const id = '2f0c8a1e-3b4d-4c5e-8f60-0123456789ab';
  const f = leerFiltros({ vista: 'barbero', barbero: id, dia: '2026-12-10', pagina: '2' }, '2026-12-16');
  assert.equal(f.vista, 'barbero'); assert.equal(f.barbero, id); assert.equal(f.dia, '2026-12-10');
  assert.equal(urlCitas(f), `/admin/citas?vista=barbero&barbero=${id}&dia=2026-12-10&pagina=2`);
  assert.equal(urlCitas(f, { dia: '', pagina: 1 }), `/admin/citas?vista=barbero&barbero=${id}`);
  assert.equal(leerFiltros({ vista: 'barbero', dia: 'basura' }, '2026-12-16').dia, '');
  assert.equal(leerFiltros({ vista: 'raro' }, '2026-12-16').vista, 'dia');
});

test('vista por día: muestra a todo el equipo, aunque venga un barbero en la dirección', () => {
  const f = leerFiltros({ fecha: '2026-12-20', barbero: '2f0c8a1e-3b4d-4c5e-8f60-0123456789ab' }, '2026-12-16');
  assert.equal(urlCitas(f), '/admin/citas?fecha=2026-12-20');
  // al cambiar de pestaña conserva la fecha
  assert.equal(urlCitas(f, { vista: 'barbero' }), '/admin/citas?vista=barbero&barbero=2f0c8a1e-3b4d-4c5e-8f60-0123456789ab');
});

test('contarBarberos cuenta barberos y admins que atienden, separando activos', () => {
  const filas = [
    { barberia_id: 'a', rol: 'admin', atiende_clientes: false, activo: true },
    { barberia_id: 'a', rol: 'barbero', atiende_clientes: true, activo: true },
    { barberia_id: 'a', rol: 'barbero', atiende_clientes: true, activo: false },
    { barberia_id: 'b', rol: 'admin', atiende_clientes: true, activo: true },
  ];
  const c = contarBarberos(filas);
  assert.deepEqual(c.get('a'), { total: 2, activos: 1 });
  assert.deepEqual(c.get('b'), { total: 1, activos: 1 });
  assert.equal(c.get('c'), undefined);
  assert.equal(cuentaComoBarbero({ rol: 'admin', atiende_clientes: false }), false);
});

import { sesionExpirada, debeRefrescar, esCookieDeSesion, limiteInactividadMs } from '../src/lib/inactividad.js';
import { imagenesArranque, PANTALLAS } from '../src/lib/arranque.js';

test('sesión: expira solo pasada 1 hora sin actividad', () => {
  const ahora = 1_800_000_000_000;
  const LIM = limiteInactividadMs(1);
  assert.equal(LIM, 3_600_000);
  assert.equal(limiteInactividadMs(''), 0);                               // sin configurar: nunca cierra
  assert.equal(limiteInactividadMs(undefined), 0);
  assert.equal(limiteInactividadMs('12'), 43_200_000);
  assert.equal(sesionExpirada(ahora - 99 * 3_600_000, ahora, 0), false);  // límite 0 = apagado
  assert.equal(sesionExpirada(ahora - 59 * 60_000, ahora, LIM), false);
  assert.equal(sesionExpirada(ahora - 3_600_000, ahora, LIM), false);          // justo 1 hora: todavía vale
  assert.equal(sesionExpirada(ahora - 3_600_001, ahora, LIM), true);
  assert.equal(sesionExpirada(undefined, ahora, LIM), false);                  // sin marca (sesión anterior a este cambio): se estrena una
  assert.equal(sesionExpirada('basura', ahora, LIM), false);
  assert.equal(sesionExpirada(String(ahora - 2 * 3_600_000), ahora, LIM), true); // las cookies llegan como texto
});

test('sesión: la marca se refresca cada 30 segundos, no en cada petición', () => {
  const ahora = 1_800_000_000_000;
  assert.equal(debeRefrescar(undefined, ahora), true);
  assert.equal(debeRefrescar(ahora - 10_000, ahora), false);
  assert.equal(debeRefrescar(ahora - 31_000, ahora), true);
});

test('sesión: reconoce las cookies de acceso de Supabase', () => {
  assert.equal(esCookieDeSesion('sb-abcdef-auth-token'), true);
  assert.equal(esCookieDeSesion('sb-abcdef-auth-token.0'), true);
  assert.equal(esCookieDeSesion('sb-abcdef-auth-token-code-verifier'), false);
  assert.equal(esCookieDeSesion('bg_actividad'), false);
});

test('arranque del iPhone: una imagen por pantalla, sin repetir', () => {
  assert.equal(imagenesArranque.length, PANTALLAS.length);
  assert.equal(new Set(imagenesArranque.map((i) => i.url)).size, PANTALLAS.length);
  assert.ok(imagenesArranque.every((i) => /^\/arranque\/iphone-\d+x\d+\.png$/.test(i.url) && i.media.includes('portrait')));
});

test('servicio de 60 min: se puede a las 10:30 o 12:30 si el barbero tiene espacio', () => {
  const dia = { ...base, horarios: [{ ...horarios[0], desde: '10:00:00', hasta: '13:00:00' }], duracion: 60 };
  assert.deepEqual(horas(horasLibres(dia)), ['15:00', '15:30', '16:00', '16:30', '17:00']);
  const ocupado = [{ inicio: aInstante(fecha, '10:00'), fin: aInstante(fecha, '10:30') }];     // cita de 30 min: la hora completa arranca a las 10:30
  assert.deepEqual(horas(horasLibres({ ...dia, ocupados: ocupado })), ['15:30', '16:00', '16:30', '17:00']);
  const choque = [{ inicio: aInstante(fecha, '11:00'), fin: aInstante(fecha, '11:30') }];       // 10:30 a 11:30 se cruzaría
  assert.ok(!horas(horasLibres({ ...dia, ocupados: choque })).includes('15:30'));
});

test('límites de reservas: por barbería, con tope más alto si el robot ya se verificó', async () => {
  const { limitesReserva, prefijoIp } = await import('../src/lib/limites.js');
  const a = limitesReserva({ barberiaId: 'A', ip: '1.2.3.4', celular: '+573001112233', verificado: false });
  const b = limitesReserva({ barberiaId: 'B', ip: '1.2.3.4', celular: '+573001112233', verificado: true });
  assert.notEqual(a[0][0], b[0][0]);                       // una barbería no gasta el cupo de otra
  assert.notEqual(a[2][0], b[2][0]);
  assert.ok(a[0][1] >= 30 && b[0][1] >= 60);               // una red compartida (familia, oficina, universidad) tiene espacio
  assert.ok(a[1][1] >= 200);                               // el tope global es solo contra robots
  assert.equal(prefijoIp('2800:484:1:2:aaaa:bbbb:cccc:dddd'), '2800:484:1:2');
  assert.equal(prefijoIp('2800:484:1:2:1:1:1:1'), prefijoIp('2800:484:1:2:9:9:9:9'));
  assert.equal(prefijoIp('::ffff:1.2.3.4'), '1.2.3.4');
  assert.equal(prefijoIp(undefined), 'sin-ip');
});

test('paginador: números con saltos', async () => {
  const { numerosDePagina } = await import('../src/lib/citas.js');
  assert.deepEqual(numerosDePagina(1, 1), [1]);
  assert.deepEqual(numerosDePagina(2, 4), [1, 2, 3, 4]);
  assert.deepEqual(numerosDePagina(1, 20), [1, 2, null, 20]);
  assert.deepEqual(numerosDePagina(10, 20), [1, null, 9, 10, 11, null, 20]);
  assert.deepEqual(numerosDePagina(20, 20), [1, null, 19, 20]);
});
