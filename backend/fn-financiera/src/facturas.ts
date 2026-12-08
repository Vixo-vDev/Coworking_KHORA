import { PutCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import {
  PRECIO_MEMBRESIA,
  calcularImpuestos,
  diaDe,
  pendientesDeFacturar,
  periodoDe,
} from './calculo.ts';
import type { Factura, Movimiento } from './calculo.ts';
import { leerConfig, leerDatosFiscales, listarPerfiles, registrarCorte } from './cuentas.ts';
import type { Perfil } from './cuentas.ts';
import {
  claves,
  consultar,
  doc,
  esCondicionFallida,
  esConflictoTransaccion,
  obtener,
  tabla,
} from './dynamo.ts';

type Resultado = { factura: boolean; total_centavos: number };
const OMITIDA: Resultado = { factura: false, total_centavos: 0 };

const putNuevo = (Item: Record<string, unknown>) => ({
  Put: { TableName: tabla(), Item, ConditionExpression: 'attribute_not_exists(PK)' },
});

// Calcula sin escribir. Devuelve null si el periodo ya tiene factura.
const prepararFactura = async (perfil: Perfil, periodo: string) => {
  const pk = claves.usuario(perfil.id_usuario);
  const skFactura = `FAC#${periodo}`;
  const [movimientos, facturas, plan] = await Promise.all([
    consultar<Movimiento>(pk, 'MOV#'),
    consultar<Factura>(pk, 'FAC#'),
    obtener<{ membresia: string }>(pk, 'MEMBRESIA'),
  ]);
  if (facturas.some((factura) => factura.SK === skFactura)) return null;

  const ahora = new Date().toISOString();
  const skCuota = `MOV#${periodo}#membresia#cuota`;
  const cuota = PRECIO_MEMBRESIA[plan?.membresia ?? 'none'] ?? 0;
  const cuotaNueva: Movimiento | undefined =
    cuota > 0 && !movimientos.some((movimiento) => movimiento.SK === skCuota)
      ? {
          SK: skCuota,
          tipo: 'cargo_membresia',
          monto_centavos: cuota,
          periodo,
          descripcion: `Cuota de membresía ${plan?.membresia} - ${periodo}`,
          creado_en: ahora,
        }
      : undefined;

  const incluidos = pendientesDeFacturar(
    cuotaNueva ? [...movimientos, cuotaNueva] : movimientos,
    facturas,
    periodo,
  );
  const subtotal = incluidos.reduce((suma, movimiento) => suma + movimiento.monto_centavos, 0);
  return { pk, skFactura, ahora, cuotaNueva, incluidos, subtotal };
};

const facturarUsuario = async (
  perfil: Perfil,
  periodo: string,
  aplicarRetenciones: boolean,
): Promise<Resultado> => {
  const preparada = await prepararFactura(perfil, periodo);
  if (!preparada) return OMITIDA;
  const { pk, skFactura, ahora, cuotaNueva, incluidos, subtotal } = preparada;

  try {
    if (subtotal <= 0) {
      // Sin monto por facturar: la cuota queda registrada para la siguiente factura.
      if (cuotaNueva) {
        await doc.send(
          new PutCommand({
            TableName: tabla(),
            Item: { PK: pk, ...cuotaNueva },
            ConditionExpression: 'attribute_not_exists(PK)',
          }),
        );
      }
      return OMITIDA;
    }

    const impuestos = calcularImpuestos(subtotal, aplicarRetenciones);
    const fiscal = await leerDatosFiscales(perfil.id_usuario);
    const escrituras: Record<string, unknown>[] = [
      putNuevo({
        PK: pk,
        SK: skFactura,
        folio: `KH-FAC-${periodo}-${perfil.id_usuario.slice(0, 8).toUpperCase()}`,
        id_usuario: perfil.id_usuario,
        email: perfil.email,
        nombre: perfil.nombre,
        datos_fiscales: fiscal ?? undefined,
        periodo,
        emitida_en: ahora,
        subtotal_centavos: subtotal,
        iva_centavos: impuestos.iva,
        retencion_iva_centavos: impuestos.retencionIva,
        retencion_isr_centavos: impuestos.retencionIsr,
        total_centavos: impuestos.total,
        movimientos: incluidos.map((movimiento) => movimiento.SK),
        conceptos: incluidos.map((movimiento) => ({
          descripcion: movimiento.descripcion,
          monto_centavos: movimiento.monto_centavos,
        })),
      }),
      putNuevo({
        PK: pk,
        SK: `MOV#${periodo}#factura#impuestos`,
        tipo: 'impuesto_factura',
        monto_centavos: impuestos.total - subtotal,
        periodo,
        descripcion: `Impuestos de la factura ${periodo}`,
        referencia: skFactura,
        creado_en: ahora,
      }),
    ];
    if (cuotaNueva) escrituras.push(putNuevo({ PK: pk, ...cuotaNueva }));

    await doc.send(new TransactWriteCommand({ TransactItems: escrituras as never }));
    return { factura: true, total_centavos: impuestos.total };
  } catch (error) {
    // Otra ejecución ya emitió esta factura.
    if (esCondicionFallida(error) || esConflictoTransaccion(error)) return OMITIDA;
    throw error;
  }
};

export const previsualizarFacturas = async (periodo: string) => {
  const [perfiles, config] = await Promise.all([listarPerfiles(), leerConfig()]);
  const preparadas = await Promise.all(perfiles.map((perfil) => prepararFactura(perfil, periodo)));
  const resumen = {
    periodo,
    usuarios: 0,
    subtotal_centavos: 0,
    iva_centavos: 0,
    retencion_iva_centavos: 0,
    retencion_isr_centavos: 0,
    total_centavos: 0,
  };
  for (const preparada of preparadas) {
    if (!preparada || preparada.subtotal <= 0) continue;
    const impuestos = calcularImpuestos(preparada.subtotal, config.aplicar_retenciones);
    resumen.usuarios += 1;
    resumen.subtotal_centavos += preparada.subtotal;
    resumen.iva_centavos += impuestos.iva;
    resumen.retencion_iva_centavos += impuestos.retencionIva;
    resumen.retencion_isr_centavos += impuestos.retencionIsr;
    resumen.total_centavos += impuestos.total;
  }
  return resumen;
};

export const generarFacturas = async (periodo: string) => {
  const [perfiles, config] = await Promise.all([listarPerfiles(), leerConfig()]);
  let generadas = 0;
  let total = 0;
  for (const perfil of perfiles) {
    const resultado = await facturarUsuario(perfil, periodo, config.aplicar_retenciones);
    if (resultado.factura) {
      generadas += 1;
      total += resultado.total_centavos;
    }
  }
  if (generadas > 0) await registrarCorte(periodo);
  return { periodo, generadas, omitidas: perfiles.length - generadas, total_centavos: total };
};

export const ejecutarCorteAutomatico = async (ahora = new Date()) => {
  const config = await leerConfig();
  if (!config.facturacion_automatica || diaDe(ahora) !== config.dia_corte) {
    return { ejecutado: false };
  }
  return { ejecutado: true, ...(await generarFacturas(periodoDe(ahora))) };
};
