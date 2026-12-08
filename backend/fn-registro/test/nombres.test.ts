import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatearNombre, validarNombreCompleto } from '../src/nombres.ts';

test('acepta nombres reales diversos', () => {
  const validos: [string, string][] = [
    ['María José', 'de la Cruz Hernández'],
    ['Li', 'Wong'],
    ['Ñuño', 'Peña'],
    ['Ana-Lucía', "O'Connor"],
    ['Jean', 'McDonald'],
    ['José', 'Pérez'],
    ['Xóchitl', 'Tlatoani'],
  ];
  for (const [nombres, apellidos] of validos) {
    assert.equal(validarNombreCompleto(nombres, apellidos), null, `${nombres} ${apellidos}`);
  }
});

test('no rechaza apellidos por coincidencias parciales', () => {
  assert.equal(validarNombreCompleto('Marta', 'Culebro'), null);
  assert.equal(validarNombreCompleto('Laura', 'Putz'), null);
});

test('rechaza motes, números, emojis y formas inválidas', () => {
  const invalidos: [string, string][] = [
    ['', 'Pérez'],
    ['Juan', ''],
    ['Juan123', 'Pérez'],
    ['Juan', 'P3rez'],
    ['Juan 😎', 'Pérez'],
    ['xX_Juan_Xx', 'Pérez'],
    ['Juaaan', 'Pérez'],
    ['J', 'Pérez'],
    ['de la', 'Cruz'],
    ['Juan', 'de la'],
    ['Admin', 'Pérez'],
    ['Lic', 'Pérez'],
    ['Juan', 'PENDEJO'],
    ['Juan', 'Cabrón'],
    ['A'.repeat(41), 'Pérez'],
  ];
  for (const [nombres, apellidos] of invalidos) {
    assert.notEqual(validarNombreCompleto(nombres, apellidos), null, `${nombres} ${apellidos}`);
  }
});

test('da formato profesional al nombre', () => {
  assert.equal(formatearNombre('  maría   josé ', 'DE LA CRUZ').completo, 'María José de la Cruz');
  assert.equal(formatearNombre('ANA-LUCÍA', "o'connor").completo, "Ana-Lucía O'Connor");
  assert.equal(formatearNombre('jean', 'McDonald').completo, 'Jean McDonald');
});
