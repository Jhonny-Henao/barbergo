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
  assert.deepEqual(horas(horasLibres({ ...nueve, duracion: 60 })), ['14:00', '15:00', '16:00']);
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
