import { Pool } from 'pg';
import type { PoolClient } from 'pg';
import rdsCa from '../../shared/certs/us-east-2-bundle.pem';
import { readDbSecret, requireEnv } from '../../shared/secrets.ts';

let poolPromise: Promise<Pool> | undefined;

const createPool = async () => {
  const secret = await readDbSecret(requireEnv('DB_SECRET_ARN'));
  const pool = new Pool({
    host: requireEnv('DB_HOST'),
    port: 5432,
    database: requireEnv('DB_NAME'),
    user: secret.username,
    password: secret.password,
    ssl: { ca: rdsCa, rejectUnauthorized: true },
    // Sin RDS Proxy (no disponible en plan gratuito): una conexión por instancia de Lambda.
    max: 1,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    query_timeout: 8000,
  });
  pool.on('error', (error) => console.error('Conexión inactiva cerrada', error.message));
  return pool;
};

export const getPool = () => {
  poolPromise ??= createPool().catch((error) => {
    poolPromise = undefined;
    throw error;
  });
  return poolPromise;
};

export const withTransaction = async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
  const pool = await getPool();
  const client = await pool.connect();
  let failure: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    failure = error as Error;
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    // Tras un error de red no se devuelve la conexión al pool.
    const broken = failure && !('code' in failure && typeof failure.code === 'string' && failure.code.length === 5);
    client.release(broken ? failure : undefined);
  }
};
