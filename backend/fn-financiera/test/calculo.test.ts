import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calcularImpuestos,
  diaDe,
  marcarPagadas,
  pendientesDeFacturar,
  periodoDe,
  resumirSaldo,
} from '../src/calculo.ts';
import type { Factura, Movimiento, TipoMovimiento } from '../src/calculo.ts';

const mov = (SK: string, tipo: TipoMovimiento, monto: number, periodo = '2026-11'): Movimiento => ({
  SK,
  tipo,
  monto_centavos: monto,
  periodo,
  descripcion: SK,
  creado_en: '2026-11-01T00:00:00.000Z',
});

const factura = (periodo: string, total: number, movimientos: string[] = []): Factura => ({
  SK: `FAC#${periodo}`,
  periodo,
  total_centavos: total,
  movimientos,
});

test('calcula IVA del 16%', () => {
  assert.deepEqual(calcularImpuestos(100000, false), {
    iva: 16000,
    retencionIva: 0,
    retencionIsr: 0,
    total: 116000,
  });
});

test('aplica retenciones solo cuando se activan', () => {
  const impuestos = calcularImpuestos(100000, true);
  assert.equal(impuestos.retencionIva, 10667);
  assert.equal(impuestos.retencionIsr, 10000);
  assert.equal(impuestos.total, 95333);
});

test('el saldo es cargos menos pagos e incluye reversas e impuestos', () => {
  const saldo = resumirSaldo([
    mov('a', 'cargo_reserva', 50000),
    mov('b', 'reversa_reserva', -20000),
    mov('c', 'impuesto_factura', 4800),
    mov('d', 'pago_manual', -10000),
  ]);
  assert.deepEqual(saldo, { cargos_centavos: 34800, pagos_centavos: 10000, saldo_centavos: 24800 });
});

test('una reversa posterior a la factura pasa a la siguiente', () => {
  const movimientos = [
    mov('cargo', 'cargo_reserva', 50000, '2026-10'),
    mov('reversa', 'reversa_reserva', -50000, '2026-10'),
    mov('nuevo', 'cargo_reserva', 70000, '2026-11'),
    mov('impuesto', 'impuesto_factura', 8000, '2026-10'),
    mov('pago', 'pago_manual', -1000, '2026-10'),
  ];
  const pendientes = pendientesDeFacturar(movimientos, [factura('2026-10', 58000, ['cargo'])], '2026-11');
  assert.deepEqual(pendientes.map((m) => m.SK), ['reversa', 'nuevo']);
});

test('no factura movimientos de periodos futuros', () => {
  const pendientes = pendientesDeFacturar([mov('futuro', 'cargo_reserva', 100, '2026-12')], [], '2026-11');
  assert.equal(pendientes.length, 0);
});

test('los pagos cubren primero la factura más antigua', () => {
  const marcadas = marcarPagadas([factura('2026-11', 200), factura('2026-10', 100)], 150);
  assert.deepEqual(marcadas.map((f) => [f.periodo, f.estado]), [
    ['2026-10', 'pagada'],
    ['2026-11', 'generada'],
  ]);
});

test('usa la zona horaria de la sede para periodo y día', () => {
  const fecha = new Date('2026-12-01T03:00:00Z');
  assert.equal(periodoDe(fecha), '2026-11');
  assert.equal(diaDe(fecha), 30);
});
