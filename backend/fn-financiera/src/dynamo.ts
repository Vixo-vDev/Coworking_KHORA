import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { requireTabla } from './entorno.ts';

export const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

export const claves = {
  usuarios: 'USUARIOS',
  usuario: (id: string) => `USER#${id}`,
  evento: (id: string) => `EVENTO#${id}`,
  config: 'CONFIG',
};

export const tabla = () => requireTabla();

export const obtener = async <T>(PK: string, SK: string) => {
  const { Item } = await doc.send(new GetCommand({ TableName: tabla(), Key: { PK, SK } }));
  return Item as T | undefined;
};

export const guardar = (Item: Record<string, unknown>) =>
  doc.send(new PutCommand({ TableName: tabla(), Item }));

export const consultar = async <T>(PK: string, prefijo: string) => {
  const items: T[] = [];
  let inicio: Record<string, unknown> | undefined;
  do {
    const respuesta = await doc.send(
      new QueryCommand({
        TableName: tabla(),
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefijo)',
        ExpressionAttributeValues: { ':pk': PK, ':prefijo': prefijo },
        ConsistentRead: true,
        ExclusiveStartKey: inicio,
      }),
    );
    items.push(...((respuesta.Items ?? []) as T[]));
    inicio = respuesta.LastEvaluatedKey;
  } while (inicio);
  return items;
};

export const esCondicionFallida = (error: unknown) => {
  const nombre = (error as { name?: string }).name;
  if (nombre === 'ConditionalCheckFailedException') return true;
  if (nombre !== 'TransactionCanceledException') return false;
  const razones = (error as { CancellationReasons?: { Code?: string }[] }).CancellationReasons ?? [];
  return razones.some((razon) => razon.Code === 'ConditionalCheckFailed');
};

export const esConflictoTransaccion = (error: unknown) => {
  const nombre = (error as { name?: string }).name;
  if (nombre === 'TransactionInProgressException') return true;
  if (nombre !== 'TransactionCanceledException') return false;
  const razones = (error as { CancellationReasons?: { Code?: string }[] }).CancellationReasons ?? [];
  return razones.some((razon) => razon.Code === 'TransactionConflict');
};
