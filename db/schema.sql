-- Base A (operativa): RDS PostgreSQL. Se puede ejecutar varias veces.
-- Todas las fechas se guardan en UTC con TIMESTAMPTZ.

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS sedes (
  id_sede      TEXT PRIMARY KEY,
  nombre       TEXT NOT NULL,
  zona_horaria TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS membresias (
  plan                TEXT PRIMARY KEY CHECK (plan IN ('none', 'flex', 'professional', 'business')),
  etiqueta            TEXT NOT NULL,
  descuento_salas_pct INTEGER NOT NULL CHECK (descuento_salas_pct BETWEEN 0 AND 100),
  creditos_mensuales  INTEGER NOT NULL CHECK (creditos_mensuales >= 0)
);

-- id_usuario es el sub de Cognito.
CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario UUID PRIMARY KEY,
  email      TEXT NOT NULL,
  nombre     TEXT NOT NULL,
  membresia  TEXT NOT NULL DEFAULT 'none' REFERENCES membresias (plan),
  creditos   INTEGER NOT NULL DEFAULT 0 CHECK (creditos >= 0),
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Staff accounts also get a row (bookings reference it); only members can hold a membership.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS es_miembro BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS espacios (
  id_espacio      TEXT PRIMARY KEY,
  id_sede         TEXT NOT NULL REFERENCES sedes (id_sede),
  nombre          TEXT NOT NULL,
  codigo          TEXT NOT NULL UNIQUE,
  tipo            TEXT NOT NULL CHECK (tipo IN ('basic', 'medium', 'premium', 'individual', 'desk')),
  etiqueta_tipo   TEXT NOT NULL,
  capacidad       INTEGER NOT NULL CHECK (capacidad > 0),
  tarifa_hora     NUMERIC(10, 2) NOT NULL CHECK (tarifa_hora >= 0),
  caracteristicas TEXT[] NOT NULL DEFAULT '{}',
  estado          TEXT NOT NULL DEFAULT 'active' CHECK (estado IN ('active', 'maintenance')),
  piso            TEXT NOT NULL,
  descripcion     TEXT NOT NULL,
  imagen_url      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS extras (
  id_extra       TEXT PRIMARY KEY,
  nombre         TEXT NOT NULL,
  costo_unitario NUMERIC(10, 2) NOT NULL CHECK (costo_unitario >= 0),
  tipo_cobro     TEXT NOT NULL CHECK (tipo_cobro IN ('per_booking', 'per_hour')),
  descripcion    TEXT NOT NULL,
  categoria      TEXT NOT NULL CHECK (categoria IN ('tech', 'catering', 'comfort'))
);

CREATE TABLE IF NOT EXISTS reservas (
  id_reserva      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo          TEXT NOT NULL UNIQUE,
  id_usuario      UUID NOT NULL REFERENCES usuarios (id_usuario),
  id_espacio      TEXT NOT NULL REFERENCES espacios (id_espacio),
  inicio          TIMESTAMPTZ NOT NULL,
  fin             TIMESTAMPTZ NOT NULL,
  estado          TEXT NOT NULL DEFAULT 'confirmada' CHECK (estado IN ('confirmada', 'cancelada')),
  minutos         INTEGER NOT NULL CHECK (minutos > 0),
  costo_base      NUMERIC(12, 2) NOT NULL CHECK (costo_base >= 0),
  costo_extras    NUMERIC(12, 2) NOT NULL CHECK (costo_extras >= 0),
  descuento_pct   INTEGER NOT NULL CHECK (descuento_pct BETWEEN 0 AND 100),
  descuento_monto NUMERIC(12, 2) NOT NULL CHECK (descuento_monto >= 0),
  creditos_usados INTEGER NOT NULL DEFAULT 0 CHECK (creditos_usados >= 0),
  total           NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  notas           TEXT,
  creada_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelada_en    TIMESTAMPTZ,
  cancelada_por   UUID REFERENCES usuarios (id_usuario),
  CONSTRAINT reservas_rango_valido CHECK (fin > inicio),
  CONSTRAINT sin_traslape EXCLUDE USING gist (
    id_espacio WITH =,
    tstzrange(inicio, fin, '[)') WITH &&
  ) WHERE (estado = 'confirmada')
);

CREATE INDEX IF NOT EXISTS reservas_usuario_inicio_idx ON reservas (id_usuario, inicio DESC);

CREATE TABLE IF NOT EXISTS reserva_extras (
  id_reserva      UUID NOT NULL REFERENCES reservas (id_reserva),
  id_extra        TEXT NOT NULL REFERENCES extras (id_extra),
  nombre          TEXT NOT NULL,
  costo_unitario  NUMERIC(10, 2) NOT NULL,
  tipo_cobro      TEXT NOT NULL,
  costo_calculado NUMERIC(12, 2) NOT NULL,
  PRIMARY KEY (id_reserva, id_extra)
);

-- Eventos para EventBridge: se guardan en la misma transacción que el cambio.
CREATE TABLE IF NOT EXISTS eventos_salida (
  id_evento    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo         TEXT NOT NULL CHECK (tipo IN ('reserva.confirmada', 'reserva.cancelada', 'membresia.asignada')),
  detalle      JSONB NOT NULL,
  creado_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
  publicado_en TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS eventos_salida_pendientes_idx
  ON eventos_salida (creado_en) WHERE publicado_en IS NULL;

-- Evita renovar dos veces los créditos del mismo mes.
CREATE TABLE IF NOT EXISTS renovaciones_creditos (
  periodo      TEXT PRIMARY KEY,
  ejecutada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
