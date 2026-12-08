import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import type { PoolClient } from 'pg';
import { requireEnv } from '../../shared/secrets.ts';
import { withTransaction } from './db.ts';

export type TipoEvento = 'reserva.confirmada' | 'reserva.cancelada' | 'membresia.asignada';

const TAMANO_LOTE = 10;
const MAX_LOTES = 5;

const eventBridge = new EventBridgeClient({
  maxAttempts: 2,
  requestHandler: { connectionTimeout: 1000, requestTimeout: 2500 },
});

export const registrarEvento = (
  client: PoolClient,
  tipo: TipoEvento,
  detalle: Record<string, unknown>,
) =>
  client.query(`INSERT INTO eventos_salida (tipo, detalle) VALUES ($1, $2)`, [
    tipo,
    JSON.stringify(detalle),
  ]);

const publicarLote = () =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT id_evento, tipo, detalle, creado_en
       FROM eventos_salida
       WHERE publicado_en IS NULL
       ORDER BY creado_en
       LIMIT ${TAMANO_LOTE}
       FOR UPDATE SKIP LOCKED`,
    );
    if (rows.length === 0) return 0;

    const respuesta = await eventBridge.send(
      new PutEventsCommand({
        Entries: rows.map((fila) => ({
          EventBusName: requireEnv('EVENT_BUS_NAME'),
          Source: 'reservahub.operativa',
          DetailType: fila.tipo,
          Detail: JSON.stringify({
            ...fila.detalle,
            id_evento: fila.id_evento,
            ocurrido_en: new Date(fila.creado_en).toISOString(),
          }),
        })),
      }),
    );

    const publicados = rows
      .filter((_, indice) => !respuesta.Entries?.[indice]?.ErrorCode)
      .map((fila) => fila.id_evento);
    if (publicados.length > 0) {
      await client.query(
        `UPDATE eventos_salida SET publicado_en = now() WHERE id_evento = ANY($1::uuid[])`,
        [publicados],
      );
    }
    return publicados.length === rows.length ? rows.length : 0;
  });

export const publicarPendientes = async () => {
  for (let lote = 0; lote < MAX_LOTES; lote += 1) {
    const publicados = await publicarLote();
    if (publicados < TAMANO_LOTE) return;
  }
};

// Si falla, el evento sigue en RDS y lo reintenta la regla programada.
export const publicarSinInterrumpir = async () => {
  try {
    await publicarPendientes();
  } catch (error) {
    console.error('No se pudieron publicar eventos', (error as Error).name, (error as Error).message);
  }
};
