import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getActor, parseGrupos, requireGrupo } from '../../shared/auth.ts';
import { HttpError } from '../../shared/http.ts';
import { calcularTarifa } from '../src/tarifas.ts';
import { parseFecha, parseReserva } from '../src/validar.ts';

const SUB = 'f1eb6510-10c1-70df-ba9a-1ac22a10f4ab';
const base = {
  tipoEspacio: 'basic',
  tarifaHoraCentavos: 28000,
  minutos: 120,
  descuentoSalasPct: 10,
  usarCreditos: false,
  extras: [],
};

test('el descuento de membresía aplica a la sala y no a los extras', () => {
  const tarifa = calcularTarifa({
    ...base,
    extras: [
      { idExtra: 'a', costoCentavos: 16000, tipoCobro: 'per_booking' },
      { idExtra: 'b', costoCentavos: 9500, tipoCobro: 'per_hour' },
    ],
  });
  assert.equal(tarifa.baseCentavos, 56000);
  assert.equal(tarifa.descuentoCentavos, 5600);
  assert.equal(tarifa.extrasCentavos, 35000);
  assert.equal(tarifa.totalCentavos, 85400);
});

test('los escritorios consumen un crédito por hora o fracción', () => {
  const tarifa = calcularTarifa({
    ...base,
    tipoEspacio: 'desk',
    tarifaHoraCentavos: 9000,
    minutos: 75,
    usarCreditos: true,
  });
  assert.equal(tarifa.creditosUsados, 2);
  assert.equal(tarifa.baseCentavos, 0);
  assert.equal(tarifa.descuentoPct, 0);
  assert.equal(tarifa.totalCentavos, 0);
});

test('las salas no consumen créditos', () => {
  const tarifa = calcularTarifa({ ...base, usarCreditos: true });
  assert.equal(tarifa.creditosUsados, 0);
  assert.equal(tarifa.baseCentavos, 56000);
});

test('lee los grupos en el formato de HTTP API', () => {
  assert.deepEqual(parseGrupos('[admin miembro]'), ['miembro', 'admin']);
  assert.deepEqual(parseGrupos('[otro]'), []);
  assert.deepEqual(parseGrupos(undefined), []);
});

test('rechaza tokens sin sub válido o que no sean ID token', () => {
  assert.throws(() => getActor(undefined), (e: HttpError) => e.status === 401);
  assert.throws(() => getActor({ sub: 'x', token_use: 'id' }), (e: HttpError) => e.status === 401);
  assert.throws(() => getActor({ sub: SUB, token_use: 'access' }), (e: HttpError) => e.status === 401);
});

test('acepta sub de Cognito con variante fuera del RFC', () => {
  const actor = getActor({
    sub: 'f408e4d8-c0a1-70ab-0162-308655bb11a8',
    token_use: 'id',
    'cognito:groups': '[miembro]',
  });
  assert.equal(actor.sub, 'f408e4d8-c0a1-70ab-0162-308655bb11a8');
});

test('rechaza cuentas sin rol y roles no permitidos', () => {
  assert.throws(() => getActor({ sub: SUB, token_use: 'id' }), (e: HttpError) => e.status === 403);
  const actor = getActor({ sub: SUB, token_use: 'id', email: 'a@b.mx', 'cognito:groups': '[finanzas]' });
  assert.throws(() => requireGrupo(actor, 'miembro', 'admin'), (e: HttpError) => e.status === 403);
});

test('convierte fechas con zona a UTC', () => {
  const reserva = parseReserva({
    id_espacio: 'space-1',
    inicio: '2026-12-01T10:00:00-06:00',
    fin: '2026-12-01T11:30:00-06:00',
  });
  assert.equal(reserva.inicio.toISOString(), '2026-12-01T16:00:00.000Z');
  assert.equal(reserva.minutos, 90);
});

test('valida la fecha de disponibilidad', () => {
  assert.equal(parseFecha('2026-12-01'), '2026-12-01');
  for (const fecha of [undefined, '2026-13-01', '2026-02-30', '01/12/2026']) {
    assert.throws(() => parseFecha(fecha), (e: HttpError) => e.status === 422);
  }
});

test('rechaza horarios inválidos', () => {
  const casos = [
    { inicio: '2026-12-01T10:00:00', fin: '2026-12-01T11:00:00' },
    { inicio: '2026-12-01T11:00:00Z', fin: '2026-12-01T10:00:00Z' },
    { inicio: '2026-12-01T10:00:00Z', fin: '2026-12-02T10:01:00Z' },
    { inicio: '2026-12-01T10:00:00Z', fin: '2026-12-01T10:00:30Z' },
  ];
  for (const caso of casos) {
    assert.throws(
      () => parseReserva({ id_espacio: 'space-1', ...caso }),
      (e: HttpError) => e.status === 422,
    );
  }
});
