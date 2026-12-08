import { PutCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { isUuid } from '../../shared/auth.ts';
import type { Movimiento } from './calculo.ts';
import { claves, doc, esCondicionFallida, guardar, tabla } from './dynamo.ts';

interface DetalleBase {
  id_evento: string;
  id_usuario: string;
  email: string;
  nombre: string;
  ocurrido_en: string;
}

interface DetalleReserva extends DetalleBase {
  id_reserva: string;
  codigo: string;
  espacio: string;
  periodo: string;
  total_centavos: number;
}

interface DetalleMembresia extends DetalleBase {
  membresia: string;
}

export interface EventoOperativo {
  source: string;
  'detail-type': string;
  detail: DetalleBase & Record<string, unknown>;
}

const validarBase = (detalle: DetalleBase) => {
  if (!isUuid(detalle.id_evento) || !isUuid(detalle.id_usuario)) {
    throw new Error('Evento con identificadores inválidos.');
  }
};

const guardarPerfil = (detalle: DetalleBase) =>
  guardar({
    PK: claves.usuarios,
    SK: claves.usuario(detalle.id_usuario),
    id_usuario: detalle.id_usuario,
    email: detalle.email,
    nombre: detalle.nombre,
  });

const registrarUnaVez = async (detalle: DetalleBase, movimiento?: Movimiento) => {
  const marca = {
    Put: {
      TableName: tabla(),
      Item: { PK: claves.evento(detalle.id_evento), SK: 'EVENTO', procesado_en: new Date().toISOString() },
      ConditionExpression: 'attribute_not_exists(PK)',
    },
  };
  const escrituras = movimiento
    ? [
        marca,
        {
          Put: {
            TableName: tabla(),
            Item: { PK: claves.usuario(detalle.id_usuario), ...movimiento },
            ConditionExpression: 'attribute_not_exists(PK)',
          },
        },
      ]
    : [marca];
  try {
    await doc.send(new TransactWriteCommand({ TransactItems: escrituras }));
  } catch (error) {
    // Evento repetido: ya se aplicó y no debe duplicar el movimiento.
    if (!esCondicionFallida(error)) throw error;
  }
};

const procesarReserva = async (tipo: string, detalle: DetalleReserva) => {
  if (!isUuid(detalle.id_reserva) || !/^\d{4}-\d{2}$/.test(detalle.periodo)) {
    throw new Error('Evento de reserva inválido.');
  }
  if (!Number.isInteger(detalle.total_centavos) || detalle.total_centavos < 0) {
    throw new Error('Evento de reserva con total inválido.');
  }
  await guardarPerfil(detalle);
  if (detalle.total_centavos === 0) {
    await registrarUnaVez(detalle);
    return;
  }

  const cancelada = tipo === 'reserva.cancelada';
  const sufijo = cancelada ? 'reversa' : 'cargo';
  await registrarUnaVez(detalle, {
    SK: `MOV#${detalle.periodo}#reserva#${detalle.id_reserva}#${sufijo}`,
    tipo: cancelada ? 'reversa_reserva' : 'cargo_reserva',
    monto_centavos: cancelada ? -detalle.total_centavos : detalle.total_centavos,
    periodo: detalle.periodo,
    descripcion: `${cancelada ? 'Cancelación de reserva' : 'Reserva'} ${detalle.codigo} - ${detalle.espacio}`,
    referencia: detalle.id_reserva,
    creado_en: detalle.ocurrido_en,
  });
};

const procesarMembresia = async (detalle: DetalleMembresia) => {
  await guardarPerfil(detalle);
  try {
    await doc.send(
      new PutCommand({
        TableName: tabla(),
        Item: {
          PK: claves.usuario(detalle.id_usuario),
          SK: 'MEMBRESIA',
          membresia: detalle.membresia,
          actualizado_en: detalle.ocurrido_en,
        },
        // Un evento atrasado no reemplaza un plan más reciente.
        ConditionExpression: 'attribute_not_exists(PK) OR actualizado_en < :fecha',
        ExpressionAttributeValues: { ':fecha': detalle.ocurrido_en },
      }),
    );
  } catch (error) {
    if (!esCondicionFallida(error)) throw error;
  }
  await registrarUnaVez(detalle);
};

export const procesarEvento = async (evento: EventoOperativo) => {
  const tipo = evento['detail-type'];
  validarBase(evento.detail);
  if (tipo === 'reserva.confirmada' || tipo === 'reserva.cancelada') {
    await procesarReserva(tipo, evento.detail as unknown as DetalleReserva);
  } else if (tipo === 'membresia.asignada') {
    await procesarMembresia(evento.detail as unknown as DetalleMembresia);
  } else {
    throw new Error(`Tipo de evento no soportado: ${tipo}`);
  }
};
