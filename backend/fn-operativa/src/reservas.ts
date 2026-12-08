import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { Actor } from '../../shared/auth.ts';
import { asegurarUsuario } from './catalogo.ts';
import { getPool, withTransaction } from './db.ts';
import { registrarEvento } from './eventos.ts';
import type { TipoEvento } from './eventos.ts';
import { HttpError } from '../../shared/http.ts';
import { aCentavos, aPesos, calcularTarifa } from './tarifas.ts';
import type { ExtraTarifa } from './tarifas.ts';
import type { ReservaInput } from './validar.ts';

const LIMITE_SIN_MEMBRESIA = 3;

const SELECT_RESERVA = `
  SELECT r.*, e.nombre AS espacio, e.codigo AS codigo_espacio, e.tipo AS tipo_espacio, s.zona_horaria, u.email,
    u.nombre AS nombre_usuario,
    to_char(r.inicio AT TIME ZONE s.zona_horaria, 'YYYY-MM') AS periodo,
    COALESCE(
      (SELECT json_agg(json_build_object(
          'id_extra', x.id_extra, 'nombre', x.nombre, 'costo_calculado', x.costo_calculado))
       FROM reserva_extras x WHERE x.id_reserva = r.id_reserva),
      '[]'::json
    ) AS extras
  FROM reservas r
  JOIN espacios e USING (id_espacio)
  JOIN sedes s USING (id_sede)
  JOIN usuarios u ON u.id_usuario = r.id_usuario`;

const eventoDeReserva = (client: PoolClient, tipo: TipoEvento, reserva: Record<string, any>) =>
  registrarEvento(client, tipo, {
    id_reserva: reserva.id_reserva,
    codigo: reserva.codigo,
    id_usuario: reserva.id_usuario,
    email: reserva.email,
    nombre: reserva.nombre_usuario,
    espacio: reserva.espacio,
    periodo: reserva.periodo,
    total_centavos: aCentavos(reserva.total),
  });

export const listarReservas = async (actor: Actor) => {
  const pool = await getPool();
  const verTodas = actor.grupos.includes('admin');
  const { rows } = await pool.query(
    `${SELECT_RESERVA} ${verTodas ? '' : 'WHERE r.id_usuario = $1'} ORDER BY r.inicio DESC LIMIT 500`,
    verTodas ? [] : [actor.sub],
  );
  return rows;
};

export const crearReserva = async (actor: Actor, input: ReservaInput) => {
  if (input.inicio.getTime() < Date.now() - 5 * 60000) {
    throw new HttpError(422, 'HORARIO_PASADO', 'Elige un horario futuro.');
  }
  try {
    return await withTransaction(async (client) => {
      // El upsert bloquea la fila del usuario y serializa el uso de sus créditos.
      const usuario = await asegurarUsuario(client, actor);
      if (usuario.membresia === 'none') {
        const activas = await client.query(
          `SELECT count(*)::int AS total FROM reservas
           WHERE id_usuario = $1 AND estado = 'confirmada' AND fin > now()`,
          [actor.sub],
        );
        if (activas.rows[0].total >= LIMITE_SIN_MEMBRESIA) {
          throw new HttpError(
            422,
            'LIMITE_RESERVAS',
            `Sin membresía puedes tener hasta ${LIMITE_SIN_MEMBRESIA} reservas futuras activas.`,
          );
        }
      }

      const plan = await client.query(
        `SELECT descuento_salas_pct FROM membresias WHERE plan = $1`,
        [usuario.membresia],
      );

      const espacios = await client.query(
        `SELECT tipo, tarifa_hora, estado FROM espacios WHERE id_espacio = $1`,
        [input.idEspacio],
      );
      const espacio = espacios.rows[0];
      if (!espacio) throw new HttpError(404, 'NO_ENCONTRADO', 'El espacio no existe.');
      if (espacio.estado !== 'active') {
        throw new HttpError(422, 'ESPACIO_INACTIVO', 'El espacio está en mantenimiento.');
      }
      if (input.usarCreditos && espacio.tipo !== 'desk') {
        throw new HttpError(422, 'CREDITOS_NO_APLICAN', 'Los créditos solo aplican a escritorios.');
      }

      const catalogo = await client.query(
        `SELECT id_extra, nombre, costo_unitario, tipo_cobro FROM extras WHERE id_extra = ANY($1)`,
        [input.extras],
      );
      if (catalogo.rows.length !== input.extras.length) {
        throw new HttpError(422, 'EXTRA_INVALIDO', 'Algún extra no existe.');
      }
      const extras: ExtraTarifa[] = catalogo.rows.map((extra) => ({
        idExtra: extra.id_extra,
        costoCentavos: aCentavos(extra.costo_unitario),
        tipoCobro: extra.tipo_cobro,
      }));

      const tarifa = calcularTarifa({
        tipoEspacio: espacio.tipo,
        tarifaHoraCentavos: aCentavos(espacio.tarifa_hora),
        minutos: input.minutos,
        descuentoSalasPct: plan.rows[0].descuento_salas_pct,
        usarCreditos: input.usarCreditos,
        extras,
      });

      if (tarifa.creditosUsados > usuario.creditos) {
        throw new HttpError(422, 'CREDITOS_INSUFICIENTES', 'No tienes créditos suficientes.');
      }

      const codigo = `KH-BK-${randomBytes(4).toString('hex').toUpperCase()}`;
      const creada = await client.query(
        `INSERT INTO reservas
           (codigo, id_usuario, id_espacio, inicio, fin, minutos, costo_base, costo_extras,
            descuento_pct, descuento_monto, creditos_usados, total, notas)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING id_reserva`,
        [
          codigo,
          actor.sub,
          input.idEspacio,
          input.inicio.toISOString(),
          input.fin.toISOString(),
          input.minutos,
          aPesos(tarifa.baseCentavos),
          aPesos(tarifa.extrasCentavos),
          tarifa.descuentoPct,
          aPesos(tarifa.descuentoCentavos),
          tarifa.creditosUsados,
          aPesos(tarifa.totalCentavos),
          input.notas,
        ],
      );
      const idReserva: string = creada.rows[0].id_reserva;

      for (const detalle of tarifa.detalleExtras) {
        const extra = catalogo.rows.find((fila) => fila.id_extra === detalle.idExtra);
        await client.query(
          `INSERT INTO reserva_extras
             (id_reserva, id_extra, nombre, costo_unitario, tipo_cobro, costo_calculado)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [idReserva, detalle.idExtra, extra.nombre, extra.costo_unitario, extra.tipo_cobro, aPesos(detalle.costoCentavos)],
        );
      }

      if (tarifa.creditosUsados > 0) {
        await client.query(`UPDATE usuarios SET creditos = creditos - $1 WHERE id_usuario = $2`, [
          tarifa.creditosUsados,
          actor.sub,
        ]);
      }

      const { rows } = await client.query(`${SELECT_RESERVA} WHERE r.id_reserva = $1`, [idReserva]);
      await eventoDeReserva(client, 'reserva.confirmada', rows[0]);
      return rows[0];
    });
  } catch (error) {
    const pgError = error as { code?: string; constraint?: string };
    if (pgError.code === '23P01' && pgError.constraint === 'sin_traslape') {
      throw new HttpError(409, 'TRASLAPE', 'El espacio ya está reservado en ese horario.');
    }
    throw error;
  }
};

export const cancelarReserva = (actor: Actor, idReserva: string) =>
  withTransaction(async (client) => {
    await asegurarUsuario(client, actor);
    const { rows } = await client.query(
      `SELECT id_usuario, estado, creditos_usados FROM reservas WHERE id_reserva = $1 FOR UPDATE`,
      [idReserva],
    );
    const reserva = rows[0];
    const puedeCancelar =
      reserva &&
      (actor.grupos.includes('admin') ||
        (actor.grupos.includes('miembro') && reserva.id_usuario === actor.sub));
    // Se responde 404 para no revelar reservas de otros usuarios.
    if (!puedeCancelar) throw new HttpError(404, 'NO_ENCONTRADO', 'La reserva no existe.');
    if (reserva.estado === 'cancelada') {
      throw new HttpError(409, 'YA_CANCELADA', 'La reserva ya estaba cancelada.');
    }

    await client.query(
      `UPDATE reservas SET estado = 'cancelada', cancelada_en = now(), cancelada_por = $1
       WHERE id_reserva = $2`,
      [actor.sub, idReserva],
    );
    if (reserva.creditos_usados > 0) {
      // Con tope mensual, por si ya se renovaron entre la reserva y la cancelación.
      await client.query(
        `UPDATE usuarios u SET creditos = LEAST(u.creditos + $1, m.creditos_mensuales)
         FROM membresias m
         WHERE m.plan = u.membresia AND u.id_usuario = $2`,
        [reserva.creditos_usados, reserva.id_usuario],
      );
    }
    const actualizada = await client.query(`${SELECT_RESERVA} WHERE r.id_reserva = $1`, [idReserva]);
    await eventoDeReserva(client, 'reserva.cancelada', actualizada.rows[0]);
    return actualizada.rows[0];
  });
