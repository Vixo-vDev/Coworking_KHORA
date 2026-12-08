import { isUuid } from '../../shared/auth.ts';
import { HttpError } from '../../shared/http.ts';
import { periodoDe } from './calculo.ts';

const METODOS = ['transfer', 'pos_terminal', 'cash', 'check'];
const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
const MAX_PAGO_CENTAVOS = 1000000000;

const invalido = (mensaje: string) => new HttpError(422, 'DATOS_INVALIDOS', mensaje);

const texto = (valor: unknown, campo: string, max: number) => {
  if (typeof valor !== 'string' || !valor.trim() || valor.length > max) {
    throw invalido(`El campo ${campo} no es válido.`);
  }
  return valor.trim();
};

const opcional = (valor: unknown, campo: string, max: number) =>
  valor === undefined || valor === null || valor === '' ? undefined : texto(valor, campo, max);

export interface PagoInput {
  idPago: string;
  idUsuario: string;
  montoCentavos: number;
  metodo: string;
  folio?: string;
  notas?: string;
}

export const parsePago = (body: Record<string, unknown>): PagoInput => {
  const idPago = texto(body.id_pago, 'id_pago', 36);
  const idUsuario = texto(body.id_usuario, 'id_usuario', 36);
  if (!isUuid(idPago) || !isUuid(idUsuario)) throw invalido('Los identificadores no son válidos.');

  const monto = body.monto;
  if (typeof monto !== 'number' || !Number.isFinite(monto) || monto <= 0) {
    throw invalido('monto debe ser mayor a 0.');
  }
  const montoCentavos = Math.round(monto * 100);
  if (Math.abs(monto * 100 - montoCentavos) > 1e-6 || montoCentavos > MAX_PAGO_CENTAVOS) {
    throw invalido('monto debe tener máximo 2 decimales y estar dentro del límite.');
  }
  const metodo = texto(body.metodo, 'metodo', 20);
  if (!METODOS.includes(metodo)) throw invalido('metodo no es válido.');

  return {
    idPago,
    idUsuario,
    montoCentavos,
    metodo,
    folio: opcional(body.folio, 'folio', 60),
    notas: opcional(body.notas, 'notas', 500),
  };
};

export const parsePeriodo = (body: Record<string, unknown>) => {
  const periodo = texto(body.periodo, 'periodo', 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) throw invalido('periodo debe ser AAAA-MM.');
  if (periodo > periodoDe(new Date())) throw invalido('No se puede facturar un periodo futuro.');
  return periodo;
};

export interface ConfigInput {
  dia_corte: number;
  facturacion_automatica: boolean;
  aplicar_retenciones: boolean;
}

export const parseConfig = (body: Record<string, unknown>): ConfigInput => {
  const { dia_corte: dia, facturacion_automatica: automatica, aplicar_retenciones: retenciones } = body;
  if (typeof dia !== 'number' || !Number.isInteger(dia) || dia < 1 || dia > 28) {
    throw invalido('dia_corte debe estar entre 1 y 28.');
  }
  if (typeof automatica !== 'boolean' || typeof retenciones !== 'boolean') {
    throw invalido('facturacion_automatica y aplicar_retenciones deben ser booleanos.');
  }
  return { dia_corte: dia, facturacion_automatica: automatica, aplicar_retenciones: retenciones };
};

export interface DatosFiscales {
  rfc: string;
  razon_social: string;
  regimen_fiscal: string;
  codigo_postal: string;
  uso_cfdi: string;
}

export const parseFiscales = (body: Record<string, unknown>): DatosFiscales => {
  const rfc = texto(body.rfc, 'rfc', 13).toUpperCase();
  if (!RFC.test(rfc)) throw invalido('rfc no es válido.');
  const codigoPostal = texto(body.codigo_postal, 'codigo_postal', 5);
  if (!/^\d{5}$/.test(codigoPostal)) throw invalido('codigo_postal no es válido.');
  return {
    rfc,
    razon_social: texto(body.razon_social, 'razon_social', 200),
    regimen_fiscal: texto(body.regimen_fiscal, 'regimen_fiscal', 120),
    codigo_postal: codigoPostal,
    uso_cfdi: texto(body.uso_cfdi, 'uso_cfdi', 120),
  };
};
