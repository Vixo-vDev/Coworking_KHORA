import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { HttpError } from '../../shared/http.ts';
import { marcarPagadas, periodoDe, resumirSaldo } from './calculo.ts';
import type { Factura, Movimiento } from './calculo.ts';
import {
  claves,
  consultar,
  doc,
  esCondicionFallida,
  esConflictoTransaccion,
  guardar,
  obtener,
  tabla,
} from './dynamo.ts';
import type { ConfigInput, DatosFiscales, PagoInput } from './validar.ts';

export interface Perfil {
  id_usuario: string;
  email: string;
  nombre: string;
}

export const CONFIG_INICIAL: ConfigInput = {
  dia_corte: 28,
  facturacion_automatica: false,
  aplicar_retenciones: false,
};

const limpiar = <T extends Record<string, unknown>>({ PK: _pk, ...resto }: T) => resto;

export const leerConfig = async () => {
  const [guardada, corte] = await Promise.all([
    obtener<ConfigInput>(claves.config, 'FACTURACION'),
    obtener<{ fecha: string; periodo: string }>(claves.config, 'ULTIMO_CORTE'),
  ]);
  return {
    dia_corte: guardada?.dia_corte ?? CONFIG_INICIAL.dia_corte,
    facturacion_automatica: guardada?.facturacion_automatica ?? CONFIG_INICIAL.facturacion_automatica,
    aplicar_retenciones: guardada?.aplicar_retenciones ?? CONFIG_INICIAL.aplicar_retenciones,
    ultimo_corte: corte ? { fecha: corte.fecha, periodo: corte.periodo } : null,
  };
};

export const guardarConfig = async (config: ConfigInput) => {
  await guardar({ PK: claves.config, SK: 'FACTURACION', ...config });
  return leerConfig();
};

export const registrarCorte = (periodo: string) =>
  guardar({ PK: claves.config, SK: 'ULTIMO_CORTE', periodo, fecha: new Date().toISOString() });

export const listarPerfiles = () => consultar<Perfil>(claves.usuarios, 'USER#');

export const obtenerPerfil = (idUsuario: string) =>
  obtener<Perfil>(claves.usuarios, claves.usuario(idUsuario));

export const estadoDeCuenta = async (idUsuario: string) => {
  const pk = claves.usuario(idUsuario);
  const [perfil, movimientos, facturas] = await Promise.all([
    obtenerPerfil(idUsuario),
    consultar<Movimiento>(pk, 'MOV#'),
    consultar<Factura>(pk, 'FAC#'),
  ]);
  const saldo = resumirSaldo(movimientos);
  // Una reversa aún no aplicada en otra factura también reduce lo que se debe.
  const facturados = new Set(facturas.flatMap((factura) => factura.movimientos));
  const creditos = movimientos
    .filter((movimiento) => movimiento.tipo === 'reversa_reserva' && !facturados.has(movimiento.SK))
    .reduce((suma, movimiento) => suma - movimiento.monto_centavos, 0);
  return {
    id_usuario: idUsuario,
    email: perfil?.email ?? null,
    nombre: perfil?.nombre ?? null,
    ...saldo,
    movimientos: movimientos
      .map(limpiar)
      .sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en))),
    facturas: marcarPagadas(facturas, saldo.pagos_centavos + creditos).map(limpiar),
  };
};

export const resumenUsuarios = async () => {
  const perfiles = await listarPerfiles();
  return Promise.all(
    perfiles.map(async (perfil) => {
      const pk = claves.usuario(perfil.id_usuario);
      const [movimientos, plan] = await Promise.all([
        consultar<Movimiento>(pk, 'MOV#'),
        obtener<{ membresia: string }>(pk, 'MEMBRESIA'),
      ]);
      return {
        id_usuario: perfil.id_usuario,
        email: perfil.email,
        nombre: perfil.nombre,
        membresia: plan?.membresia ?? 'none',
        ...resumirSaldo(movimientos),
      };
    }),
  );
};

export const listarPagos = async () => {
  const perfiles = await listarPerfiles();
  const porUsuario = await Promise.all(
    perfiles.map(async (perfil) => {
      const movimientos = await consultar<Movimiento>(claves.usuario(perfil.id_usuario), 'MOV#');
      return movimientos
        .filter((movimiento) => movimiento.tipo === 'pago_manual')
        .map((movimiento) => ({
          ...limpiar(movimiento),
          creado_en: movimiento.creado_en,
          id_usuario: perfil.id_usuario,
          nombre: perfil.nombre,
          email: perfil.email,
        }));
    }),
  );
  return porUsuario
    .flat()
    .sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)));
};

export const listarFacturas = async (ids: string[]) => {
  const porUsuario = await Promise.all(
    ids.map(async (id) => {
      const estado = await estadoDeCuenta(id);
      return estado.facturas;
    }),
  );
  return porUsuario.flat();
};

export const registrarPago = async (
  pago: PagoInput,
  registradoPor: string,
  registradoPorNombre: string,
) => {
  const perfil = await obtenerPerfil(pago.idUsuario);
  if (!perfil) throw new HttpError(404, 'NO_ENCONTRADO', 'El usuario no tiene cuenta financiera.');

  const ahora = new Date();
  const periodo = periodoDe(ahora);
  const movimiento = {
    PK: claves.usuario(pago.idUsuario),
    SK: `MOV#${periodo}#pago#${pago.idPago}`,
    tipo: 'pago_manual',
    monto_centavos: -pago.montoCentavos,
    periodo,
    descripcion: `Pago registrado (${pago.metodo})`,
    metodo: pago.metodo,
    folio: pago.folio,
    notas: pago.notas,
    registrado_por: registradoPor,
    registrado_por_nombre: registradoPorNombre,
    referencia: pago.idPago,
    creado_en: ahora.toISOString(),
  };

  // El id_pago también bloquea el reenvío en otro mes.
  const clavePago = { PK: claves.evento(pago.idPago), SK: 'PAGO', id_usuario: pago.idUsuario };
  try {
    await doc.send(
      new TransactWriteCommand({
        TransactItems: [clavePago, movimiento].map((Item) => ({
          Put: { TableName: tabla(), Item, ConditionExpression: 'attribute_not_exists(PK)' },
        })),
      }),
    );
  } catch (error) {
    if (esCondicionFallida(error) || esConflictoTransaccion(error)) {
      throw new HttpError(409, 'PAGO_DUPLICADO', 'Ese pago ya fue registrado.');
    }
    throw error;
  }
  const { PK: _pk, ...respuesta } = movimiento;
  return respuesta;
};

export const leerDatosFiscales = async (idUsuario: string) => {
  const datos = await obtener<Record<string, unknown>>(claves.usuario(idUsuario), 'FISCAL');
  if (!datos) return null;
  const { PK: _pk, SK: _sk, ...resto } = datos;
  return resto;
};

export const guardarDatosFiscales = async (idUsuario: string, datos: DatosFiscales) => {
  await guardar({ PK: claves.usuario(idUsuario), SK: 'FISCAL', ...datos });
  return datos;
};
