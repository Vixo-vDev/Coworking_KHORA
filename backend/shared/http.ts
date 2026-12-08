import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const json = (status: number, body: unknown): APIGatewayProxyStructuredResultV2 => ({
  statusCode: status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
});

export const parseBody = (raw: string | undefined, isBase64: boolean): Record<string, unknown> => {
  if (!raw) throw new HttpError(400, 'CUERPO_INVALIDO', 'La petición no tiene cuerpo.');
  const text = isBase64 ? Buffer.from(raw, 'base64').toString('utf8') : raw;
  if (text.length > 20000) throw new HttpError(413, 'CUERPO_GRANDE', 'El cuerpo es demasiado grande.');
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'CUERPO_INVALIDO', 'El cuerpo debe ser un objeto JSON.');
  }
};
