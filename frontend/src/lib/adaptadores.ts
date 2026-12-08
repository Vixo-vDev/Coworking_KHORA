import {
  Booking,
  BillingConfig,
  BillingPreview,
  ExtraItem,
  FinancialAccount,
  FiscalData,
  Invoice,
  MembershipTier,
  PaymentMethod,
  Space,
  Transaction,
  TransactionType,
  User,
} from '../types';
import { etiquetaPeriodo, fechaSede } from './fechas';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fila = Record<string, any>;

const pesos = (centavos: unknown) => Number(centavos ?? 0) / 100;

export const FISCAL_VACIO: FiscalData = {
  rfc: '',
  razonSocial: '',
  regimenFiscal: '601 - General de Ley Personas Morales',
  codigoPostal: '',
  usoCfdi: 'G03 - Gastos en general',
};

export const aFiscal = (fila: Fila | null): FiscalData =>
  fila
    ? {
        rfc: fila.rfc ?? '',
        razonSocial: fila.razon_social ?? '',
        regimenFiscal: fila.regimen_fiscal ?? FISCAL_VACIO.regimenFiscal,
        codigoPostal: fila.codigo_postal ?? '',
        usoCfdi: fila.uso_cfdi ?? FISCAL_VACIO.usoCfdi,
      }
    : FISCAL_VACIO;

export const deFiscal = (datos: FiscalData) => ({
  rfc: datos.rfc,
  razon_social: datos.razonSocial,
  regimen_fiscal: datos.regimenFiscal,
  codigo_postal: datos.codigoPostal,
  uso_cfdi: datos.usoCfdi,
});

export const aUsuario = (fila: Fila, fiscal: FiscalData = FISCAL_VACIO): User => ({
  id: fila.id_usuario,
  name: fila.nombre,
  email: fila.email,
  membership: fila.membresia as MembershipTier,
  deskCredits: Number(fila.creditos ?? 0),
  monthlyCredits: Number(fila.creditos_mensuales ?? fila.plan?.creditos_mensuales ?? 0),
  fiscalData: fiscal,
});

export const aEspacio = (fila: Fila): Space => ({
  id: fila.id_espacio,
  name: fila.nombre,
  code: fila.codigo,
  type: fila.tipo,
  typeLabel: fila.etiqueta_tipo,
  capacity: Number(fila.capacidad),
  hourlyRate: Number(fila.tarifa_hora),
  features: fila.caracteristicas ?? [],
  status: fila.estado,
  floor: fila.piso,
  description: fila.descripcion,
  imageUrl: fila.imagen_url,
});

export const deEspacio = (espacio: Omit<Space, 'id'>) => ({
  nombre: espacio.name,
  codigo: espacio.code,
  tipo: espacio.type,
  etiqueta_tipo: espacio.typeLabel,
  capacidad: espacio.capacity,
  tarifa_hora: espacio.hourlyRate,
  caracteristicas: espacio.features,
  estado: espacio.status,
  piso: espacio.floor,
  descripcion: espacio.description,
  imagen_url: espacio.imageUrl,
});

export const aExtra = (fila: Fila): ExtraItem => ({
  id: fila.id_extra,
  name: fila.nombre,
  unitCost: Number(fila.costo_unitario),
  chargeType: fila.tipo_cobro,
  description: fila.descripcion,
  category: fila.categoria,
});

export const aReserva = (fila: Fila): Booking => ({
  id: fila.id_reserva,
  code: fila.codigo,
  userId: fila.id_usuario,
  userName: fila.nombre_usuario,
  userEmail: fila.email,
  spaceId: fila.id_espacio,
  spaceName: fila.espacio,
  spaceType: fila.tipo_espacio,
  startDateTime: fila.inicio,
  endDateTime: fila.fin,
  durationHours: Number((Number(fila.minutos) / 60).toFixed(2)),
  extras: (fila.extras ?? []).map((extra: Fila) => ({
    extraId: extra.id_extra,
    name: extra.nombre,
    unitCost: 0,
    chargeType: 'per_booking' as const,
    quantity: 1,
    calculatedCost: Number(extra.costo_calculado),
  })),
  baseCost: Number(fila.costo_base),
  extrasCost: Number(fila.costo_extras),
  subtotal: Number(fila.total),
  membershipDiscountPercent: Number(fila.descuento_pct),
  membershipDiscountAmount: Number(fila.descuento_monto),
  creditsUsed: Number(fila.creditos_usados),
  totalCalculado: Number(fila.total),
  status: fila.estado === 'confirmada' ? 'confirmed' : 'cancelled',
  createdAt: fila.creada_en,
  notes: fila.notas ?? undefined,
});

const TIPOS: Record<string, TransactionType> = {
  cargo_reserva: 'booking_charge',
  reversa_reserva: 'booking_reversal',
  cargo_membresia: 'membership_charge',
  impuesto_factura: 'invoice_tax',
  pago_manual: 'manual_payment',
};

export const aMovimiento = (fila: Fila, userId: string, userName: string): Transaction => ({
  id: fila.SK,
  userId: fila.id_usuario ?? userId,
  userName: fila.nombre ?? userName,
  type: TIPOS[fila.tipo] ?? 'booking_charge',
  amount: Math.abs(pesos(fila.monto_centavos)),
  signedAmount: pesos(fila.monto_centavos),
  date: fila.creado_en,
  description: fila.descripcion,
  referenceId: fila.tipo === 'pago_manual' ? undefined : fila.referencia,
  paymentMethod: fila.metodo as PaymentMethod | undefined,
  folioComprobante: fila.folio,
  staffName: fila.registrado_por_nombre,
  notes: fila.notas,
});

export const aFactura = (fila: Fila): Invoice => ({
  id: `${fila.id_usuario}-${fila.SK}`,
  invoiceNumber: fila.folio,
  userId: fila.id_usuario,
  userName: fila.nombre,
  userRfc: fila.datos_fiscales?.rfc ?? '',
  userRazonSocial: fila.datos_fiscales?.razon_social ?? '',
  period: etiquetaPeriodo(fila.periodo),
  issueDate: fila.emitida_en,
  subtotal: pesos(fila.subtotal_centavos),
  ivaRate: 0.16,
  ivaAmount: pesos(fila.iva_centavos),
  retencionIva: pesos(fila.retencion_iva_centavos),
  retencionIsr: pesos(fila.retencion_isr_centavos),
  total: pesos(fila.total_centavos),
  status: fila.estado === 'pagada' ? 'paid' : 'generated',
  items: (fila.conceptos ?? []).map((concepto: Fila, indice: number) => ({
    id: `${fila.SK}-${indice}`,
    description: concepto.descripcion,
    quantity: 1,
    unitPrice: pesos(concepto.monto_centavos),
    total: pesos(concepto.monto_centavos),
  })),
});

export const aCuenta = (fila: Fila): FinancialAccount => ({
  id: fila.id_usuario,
  name: fila.nombre,
  email: fila.email,
  membership: (fila.membresia ?? 'none') as MembershipTier,
  totalCharges: pesos(fila.cargos_centavos),
  totalPayments: pesos(fila.pagos_centavos),
  netBalance: pesos(fila.saldo_centavos),
});

export const aConfig = (fila: Fila): BillingConfig => ({
  cutOffDay: Number(fila.dia_corte),
  autoGenerateInvoices: Boolean(fila.facturacion_automatica),
  applyRetentionMoral: Boolean(fila.aplicar_retenciones),
  lastExecutionDate: fila.ultimo_corte?.fecha ? fechaSede(fila.ultimo_corte.fecha) : undefined,
});

export const aPrevia = (fila: Fila): BillingPreview => ({
  period: fila.periodo,
  usersCount: Number(fila.usuarios),
  subtotal: pesos(fila.subtotal_centavos),
  iva: pesos(fila.iva_centavos),
  retIva: pesos(fila.retencion_iva_centavos),
  retIsr: pesos(fila.retencion_isr_centavos),
  total: pesos(fila.total_centavos),
});
