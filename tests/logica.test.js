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
  assert.deepEqual(horas(horasLibres(base)), ['14:00', '14:20', '14:40', '15:00', '15:20']);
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
