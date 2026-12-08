export interface ExtraTarifa {
  idExtra: string;
  costoCentavos: number;
  tipoCobro: 'per_booking' | 'per_hour';
}

export interface EntradaTarifa {
  tipoEspacio: string;
  tarifaHoraCentavos: number;
  minutos: number;
  descuentoSalasPct: number;
  usarCreditos: boolean;
  extras: ExtraTarifa[];
}

export interface ResultadoTarifa {
  baseCentavos: number;
  extrasCentavos: number;
  descuentoPct: number;
  descuentoCentavos: number;
  creditosUsados: number;
  totalCentavos: number;
  detalleExtras: { idExtra: string; costoCentavos: number }[];
}

export const aCentavos = (monto: string | number) => Math.round(Number(monto) * 100);
export const aPesos = (centavos: number) => (centavos / 100).toFixed(2);

// Escritorios: 1 crédito por hora o fracción. Salas: descuento solo sobre la base.
export const calcularTarifa = (entrada: EntradaTarifa): ResultadoTarifa => {
  const { tipoEspacio, tarifaHoraCentavos, minutos, descuentoSalasPct, usarCreditos, extras } =
    entrada;
  const esEscritorio = tipoEspacio === 'desk';
  const creditosUsados = esEscritorio && usarCreditos ? Math.ceil(minutos / 60) : 0;
  const baseCentavos = creditosUsados > 0 ? 0 : Math.round((tarifaHoraCentavos * minutos) / 60);

  const detalleExtras = extras.map((extra) => ({
    idExtra: extra.idExtra,
    costoCentavos:
      extra.tipoCobro === 'per_hour'
        ? Math.round((extra.costoCentavos * minutos) / 60)
        : extra.costoCentavos,
  }));
  const extrasCentavos = detalleExtras.reduce((suma, extra) => suma + extra.costoCentavos, 0);

  const descuentoPct = esEscritorio ? 0 : descuentoSalasPct;
  const descuentoCentavos = Math.round((baseCentavos * descuentoPct) / 100);

  return {
    baseCentavos,
    extrasCentavos,
    descuentoPct,
    descuentoCentavos,
    creditosUsados,
    totalCentavos: baseCentavos - descuentoCentavos + extrasCentavos,
    detalleExtras,
  };
};
