import { Client } from 'pg';
import schemaSql from '../../../db/schema.sql';
import seedSql from '../../../db/seed.sql';
import rdsCa from '../../shared/certs/us-east-2-bundle.pem';
import { readDbSecret, requireEnv } from '../../shared/secrets.ts';

const APP_TABLES_READ = ['sedes', 'membresias', 'extras'];
const APP_TABLES_WRITE = [
  'usuarios',
  'espacios',
  'reservas',
  'reserva_extras',
  'eventos_salida',
  'renovaciones_creditos',
];

// No tiene ruta en la API: solo se ejecuta con `aws lambda invoke`.
// Borra solo las cuentas temporales de las pruebas de extremo a extremo.
const limpiarPruebas = async (client: Client) => {
  const filtro = `SELECT id_usuario FROM usuarios WHERE email LIKE 'e2e-%@example.com'
    OR email LIKE 'success+e2e-%@simulator.amazonses.com'`;
  await client.query('BEGIN');
  try {
    await client.query(
      `DELETE FROM reserva_extras WHERE id_reserva IN
         (SELECT id_reserva FROM reservas WHERE id_usuario IN (${filtro}))`,
    );
    await client.query(`DELETE FROM reservas WHERE id_usuario IN (${filtro})`);
    await client.query(`UPDATE reservas SET cancelada_por = NULL WHERE cancelada_por IN (${filtro})`);
    await client.query(
      `DELETE FROM eventos_salida WHERE (detalle->>'id_usuario')::uuid IN (${filtro})`,
    );
    const { rowCount } = await client.query(`DELETE FROM usuarios WHERE id_usuario IN (${filtro})`);
    await client.query('COMMIT');
    return { ok: true, usuarios_borrados: rowCount ?? 0 };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
};

export const handler = async (event: { requestContext?: unknown; accion?: string } = {}) => {
  if (event.requestContext) throw new Error('Esta función no acepta peticiones HTTP.');

  const master = await readDbSecret(requireEnv('DB_MASTER_SECRET_ARN'));
  const app = await readDbSecret(requireEnv('DB_APP_SECRET_ARN'));
  const database = requireEnv('DB_NAME');

  const client = new Client({
    host: requireEnv('DB_HOST'),
    port: 5432,
    database,
    user: master.username,
    password: master.password,
    ssl: { ca: rdsCa, rejectUnauthorized: true },
    connectionTimeoutMillis: 10000,
  });

  await client.connect();
  if (event.accion === 'limpiar-pruebas') {
    try {
      return await limpiarPruebas(client);
    } finally {
      await client.end();
    }
  }

  try {
    await client.query('BEGIN');
    await client.query(schemaSql);
    await client.query(seedSql);

    const role = client.escapeIdentifier(app.username);
    const { rowCount } = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [
      app.username,
    ]);
    const action = rowCount ? `ALTER ROLE ${role}` : `CREATE ROLE ${role}`;
    await client.query(
      `${action} LOGIN PASSWORD ${client.escapeLiteral(app.password)}`,
    );

    await client.query(`GRANT CONNECT ON DATABASE ${client.escapeIdentifier(database)} TO ${role}`);
    await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await client.query(`GRANT SELECT ON ${APP_TABLES_READ.join(', ')} TO ${role}`);
    await client.query(`GRANT SELECT, INSERT, UPDATE ON ${APP_TABLES_WRITE.join(', ')} TO ${role}`);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  }

  try {
    const counts = await client.query(`
      SELECT
        (SELECT count(*)::int FROM espacios) AS espacios,
        (SELECT count(*)::int FROM extras) AS extras,
        (SELECT count(*)::int FROM membresias) AS membresias,
        EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sin_traslape' AND contype = 'x')
          AS sin_traslape
    `);
    return { ok: true, ...counts.rows[0] };
  } finally {
    await client.end();
  }
};
