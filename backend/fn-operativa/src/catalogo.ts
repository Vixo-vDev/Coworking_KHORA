import type { PoolClient } from 'pg';
import type { Actor } from '../../shared/auth.ts';
import { getPool, withTransaction } from './db.ts';
import { registrarEvento } from './eventos.ts';
import { HttpError } from '../../shared/http.ts';
import type { EspacioInput } from './validar.ts';

const COLUMNAS_USUARIO = `id_usuario, email, nombre, membresia, creditos`;

export const asegurarUsuario = async (client: PoolClient, actor: Actor) => {
  const { rows } = await client.query(
    `INSERT INTO usuarios (id_usuario, email, nombre, es_miembro)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id_usuario) DO UPDATE
       SET email = EXCLUDED.email, nombre = EXCLUDED.nombre, es_miembro = EXCLUDED.es_miembro
     RETURNING ${COLUMNAS_USUARIO}`,
    [actor.sub, actor.email, actor.nombre, actor.grupos.includes('miembro')],
  );
  return rows[0] as { id_usuario: string; email: string; nombre: string; membresia: string; creditos: number };
};

export const obtenerPerfil = (actor: Actor) =>
  withTransaction(async (client) => {
    const usuario = await asegurarUsuario(client, actor);
    const { rows } = await client.query(
      `SELECT etiqueta, descuento_salas_pct, creditos_mensuales FROM membresias WHERE plan = $1`,
      [usuario.membresia],
    );
    return { ...usuario, grupos: actor.grupos, plan: rows[0] };
  });

export const listarEspacios = async () => {
  const pool = await getPool();
  const { rows } = await pool.query(
    `SELECT e.*, s.zona_horaria
     FROM espacios e JOIN sedes s USING (id_sede)
     ORDER BY e.codigo`,
  );
  return rows;
};

export const listarExtras = async () => {
  const pool = await getPool();
  const { rows } = await pool.query(`SELECT * FROM extras ORDER BY id_extra`);
  return rows;
};

// Solo horarios: no revela quién reservó.
export const consultarDisponibilidad = async (idEspacio: string, fecha: string) => {
  const pool = await getPool();
  const espacio = await pool.query(
    `SELECT s.zona_horaria FROM espacios e JOIN sedes s USING (id_sede) WHERE e.id_espacio = $1`,
    [idEspacio],
  );
  if (!espacio.rows[0]) throw new HttpError(404, 'NO_ENCONTRADO', 'El espacio no existe.');
  const { rows } = await pool.query(
    `SELECT r.inicio, r.fin
     FROM reservas r
     JOIN espacios e USING (id_espacio)
     JOIN sedes s USING (id_sede)
     WHERE r.id_espacio = $1
       AND r.estado = 'confirmada'
       AND r.inicio < (($2::date + 1)::timestamp AT TIME ZONE s.zona_horaria)
       AND r.fin > ($2::date::timestamp AT TIME ZONE s.zona_horaria)
     ORDER BY r.inicio`,
    [idEspacio, fecha],
  );
  return { id_espacio: idEspacio, fecha, zona_horaria: espacio.rows[0].zona_horaria, ocupados: rows };
};

export const listarUsuarios = async () => {
  const pool = await getPool();
  const { rows } = await pool.query(
    `SELECT u.id_usuario, u.email, u.nombre, u.membresia, u.creditos, u.creado_en,
            m.etiqueta AS plan_etiqueta, m.creditos_mensuales
     FROM usuarios u JOIN membresias m ON m.plan = u.membresia
     WHERE u.es_miembro
     ORDER BY lower(u.nombre), u.email`,
  );
  return rows;
};

// Idempotente: cada mes de la sede se renueva una sola vez.
export const renovarCreditos = () =>
  withTransaction(async (client) => {
    const periodo = await client.query(
      `INSERT INTO renovaciones_creditos (periodo)
       SELECT to_char(now() AT TIME ZONE zona_horaria, 'YYYY-MM') FROM sedes WHERE id_sede = 'sede-1'
       ON CONFLICT (periodo) DO NOTHING
       RETURNING periodo`,
    );
    if (!periodo.rows[0]) return { renovados: 0 };
    const { rowCount } = await client.query(
      `UPDATE usuarios u SET creditos = m.creditos_mensuales
       FROM membresias m
       WHERE m.plan = u.membresia AND u.membresia <> 'none'`,
    );
    return { periodo: periodo.rows[0].periodo, renovados: rowCount ?? 0 };
  });

const valoresEspacio = (espacio: EspacioInput) => [
  espacio.nombre,
  espacio.codigo,
  espacio.tipo,
  espacio.etiquetaTipo,
  espacio.capacidad,
  espacio.tarifaHora,
  espacio.caracteristicas,
  espacio.estado,
  espacio.piso,
  espacio.descripcion,
  espacio.imagenUrl,
];

const conCodigoUnico = async <T>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new HttpError(409, 'CODIGO_DUPLICADO', 'Ya existe un espacio con ese código.');
    }
    throw error;
  }
};

export const crearEspacio = (espacio: EspacioInput) =>
  conCodigoUnico(async () => {
    const pool = await getPool();
    const { rows } = await pool.query(
      `INSERT INTO espacios
         (id_espacio, id_sede, nombre, codigo, tipo, etiqueta_tipo, capacidad, tarifa_hora,
          caracteristicas, estado, piso, descripcion, imagen_url)
       VALUES ('space-' || gen_random_uuid(), 'sede-1', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      valoresEspacio(espacio),
    );
    return rows[0];
  });

export const actualizarEspacio = (idEspacio: string, espacio: EspacioInput) =>
  conCodigoUnico(async () => {
    const pool = await getPool();
    const { rows } = await pool.query(
      `UPDATE espacios SET
         nombre = $1, codigo = $2, tipo = $3, etiqueta_tipo = $4, capacidad = $5, tarifa_hora = $6,
         caracteristicas = $7, estado = $8, piso = $9, descripcion = $10, imagen_url = $11
       WHERE id_espacio = $12
       RETURNING *`,
      [...valoresEspacio(espacio), idEspacio],
    );
    if (!rows[0]) throw new HttpError(404, 'NO_ENCONTRADO', 'El espacio no existe.');
    return rows[0];
  });

// Asigna el plan y deja los créditos en el cupo mensual de ese plan.
export const asignarMembresia = (idUsuario: string, plan: string) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE usuarios u
       SET membresia = m.plan, creditos = m.creditos_mensuales
       FROM membresias m
       WHERE u.id_usuario = $1 AND m.plan = $2 AND u.es_miembro
       RETURNING u.id_usuario, u.email, u.nombre, u.membresia, u.creditos`,
      [idUsuario, plan],
    );
    const usuario = rows[0];
    if (!usuario) throw new HttpError(404, 'NO_ENCONTRADO', 'No existe un miembro con ese identificador.');
    await registrarEvento(client, 'membresia.asignada', {
      id_usuario: usuario.id_usuario,
      email: usuario.email,
      nombre: usuario.nombre,
      membresia: usuario.membresia,
    });
    return usuario;
  });
