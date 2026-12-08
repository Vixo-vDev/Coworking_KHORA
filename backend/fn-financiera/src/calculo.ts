export type TipoMovimiento =
  | 'cargo_reserva'
  | 'reversa_reserva'
  | 'cargo_membresia'
  | 'impuesto_factura'
  | 'pago_manual';

export interface Movimiento {
  SK: string;
  tipo: TipoMovimiento;
  monto_centavos: number;
  periodo: string;
  descripcion: string;
  creado_en: string;
  [campo: string]: unknown;
}

export interface Factura {
  SK: string;
  periodo: string;
  total_centavos: number;
  movimientos: string[];
  [campo: string]: unknown;
}

export const ZONA_SEDE = 'America/Mexico_City';
export const IVA_PCT = 16;
const TASA_RET_IVA = 0.106667;
const TASA_RET_ISR = 0.1;

export const PRECIO_MEMBRESIA: Record<string, number> = {
  none: 0,
  flex: 120000,
  professional: 240000,
  business: 450000,
};

const FACTURABLES: TipoMovimiento[] = ['cargo_reserva', 'reversa_reserva', 'cargo_membresia'];

export const periodoDe = (fecha: Date) => {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_SEDE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(fecha);
  const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value;
  return `${valor('year')}-${valor('month')}`;
};

export const diaDe = (fecha: Date) =>
  Number(
    new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_SEDE, day: 'numeric' }).format(fecha),
  );

export const calcularImpuestos = (subtotal: number, aplicarRetenciones: boolean) => {
  const iva = Math.round((subtotal * IVA_PCT) / 100);
  const retencionIva = aplicarRetenciones ? Math.round(subtotal * TASA_RET_IVA) : 0;
  const retencionIsr = aplicarRetenciones ? Math.round(subtotal * TASA_RET_ISR) : 0;
  return { iva, retencionIva, retencionIsr, total: subtotal + iva - retencionIva - retencionIsr };
};

export const resumirSaldo = (movimientos: Movimiento[]) => {
  let cargos = 0;
  let pagos = 0;
  for (const movimiento of movimientos) {
    if (movimiento.tipo === 'pago_manual') pagos += -movimiento.monto_centavos;
    else cargos += movimiento.monto_centavos;
  }
  return { cargos_centavos: cargos, pagos_centavos: pagos, saldo_centavos: cargos - pagos };
};

// Cargos y reversas hasta el periodo que todavía no entran en una factura.
export const pendientesDeFacturar = (
  movimientos: Movimiento[],
  facturas: Factura[],
  periodo: string,
) => {
  const facturados = new Set(facturas.flatMap((factura) => factura.movimientos));
  return movimientos.filter(
    (movimiento) =>
      FACTURABLES.includes(movimiento.tipo) &&
      movimiento.periodo <= periodo &&
      !facturados.has(movimiento.SK),
  );
};

// Los pagos cubren primero las facturas más antiguas.
export const marcarPagadas = <T extends Factura>(facturas: T[], pagosCentavos: number) => {
  let acumulado = 0;
  return [...facturas]
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .map((factura) => {
      acumulado += factura.total_centavos;
      return { ...factura, estado: acumulado <= pagosCentavos ? 'pagada' : 'generada' };
    });
};
