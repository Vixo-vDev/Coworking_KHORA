import { HttpError } from '../../shared/http.ts';

const ISO_CON_ZONA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const MAX_MINUTOS = 24 * 60;
const TIPOS = ['basic', 'medium', 'premium', 'individual', 'desk'];
const ESTADOS = ['active', 'maintenance'];
export const PLANES = ['none', 'flex', 'professional', 'business'];

const invalido = (mensaje: string) => new HttpError(422, 'DATOS_INVALIDOS', mensaje);

const texto = (valor: unknown, campo: string, max = 500): string => {
  if (typeof valor !== 'string' || !valor.trim() || valor.length > max) {
    throw invalido(`El campo ${campo} no es válido.`);
  }
  return valor.trim();
};

const fecha = (valor: unknown, campo: string): Date => {
  if (typeof valor !== 'string' || !ISO_CON_ZONA.test(valor)) {
    throw invalido(`${campo} debe ser ISO 8601 con zona horaria.`);
  }
  const parsed = new Date(valor);
  if (Number.isNaN(parsed.getTime())) throw invalido(`${campo} no es una fecha válida.`);
  return parsed;
};

export interface ReservaInput {
  idEspacio: string;
  inicio: Date;
  fin: Date;
  minutos: number;
  extras: string[];
  usarCreditos: boolean;
  notas: string | null;
}

export const parseReserva = (body: Record<string, unknown>): ReservaInput => {
  const idEspacio = texto(body.id_espacio, 'id_espacio', 64);
  const inicio = fecha(body.inicio, 'inicio');
  const fin = fecha(body.fin, 'fin');
  const milisegundos = fin.getTime() - inicio.getTime();
  if (milisegundos <= 0) throw invalido('La hora final debe ser posterior a la de inicio.');
  if (milisegundos % 60000 !== 0) throw invalido('El horario debe ir en minutos exactos.');
  const minutos = milisegundos / 60000;
  if (minutos > MAX_MINUTOS) throw invalido('Una reserva no puede durar más de 24 horas.');

  const rawExtras = body.extras ?? [];
  if (!Array.isArray(rawExtras) || rawExtras.length > 20) throw invalido('extras no es válido.');
  const extras = Array.from(new Set(rawExtras.map((extra) => texto(extra, 'extras', 64))));

  if (body.usar_creditos !== undefined && typeof body.usar_creditos !== 'boolean') {
    throw invalido('usar_creditos debe ser booleano.');
  }
  const notas = body.notas === undefined || body.notas === null || body.notas === ''
    ? null
    : texto(body.notas, 'notas', 1000);

  return { idEspacio, inicio, fin, minutos, extras, usarCreditos: body.usar_creditos === true, notas };
};

export interface EspacioInput {
  nombre: string;
  codigo: string;
  tipo: string;
  etiquetaTipo: string;
  capacidad: number;
  tarifaHora: number;
  caracteristicas: string[];
  estado: string;
  piso: string;
  descripcion: string;
  imagenUrl: string;
}

export const parseEspacio = (body: Record<string, unknown>): EspacioInput => {
  const tipo = texto(body.tipo, 'tipo', 20);
  if (!TIPOS.includes(tipo)) throw invalido('tipo no es válido.');
  const estado = body.estado === undefined ? 'active' : texto(body.estado, 'estado', 20);
  if (!ESTADOS.includes(estado)) throw invalido('estado no es válido.');

  const capacidad = body.capacidad;
  if (typeof capacidad !== 'number' || !Number.isInteger(capacidad) || capacidad < 1 || capacidad > 500) {
    throw invalido('capacidad no es válida.');
  }
  const tarifaHora = body.tarifa_hora;
  if (typeof tarifaHora !== 'number' || !Number.isFinite(tarifaHora) || tarifaHora < 0 || tarifaHora > 1000000) {
    throw invalido('tarifa_hora no es válida.');
  }
  const rawCaracteristicas = body.caracteristicas ?? [];
  if (!Array.isArray(rawCaracteristicas) || rawCaracteristicas.length > 30) {
    throw invalido('caracteristicas no es válido.');
  }
  const imagenUrl = texto(body.imagen_url, 'imagen_url', 1000);
  if (!imagenUrl.startsWith('https://')) throw invalido('imagen_url debe usar https.');

  return {
    nombre: texto(body.nombre, 'nombre', 120),
    codigo: texto(body.codigo, 'codigo', 20),
    tipo,
    etiquetaTipo: texto(body.etiqueta_tipo, 'etiqueta_tipo', 120),
    capacidad,
    tarifaHora: Math.round(tarifaHora * 100) / 100,
    caracteristicas: rawCaracteristicas.map((item) => texto(item, 'caracteristicas', 120)),
    estado,
    piso: texto(body.piso, 'piso', 60),
    descripcion: texto(body.descripcion, 'descripcion', 1000),
    imagenUrl,
  };
};

export const parseFecha = (valor: unknown) => {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    throw invalido('fecha debe tener el formato AAAA-MM-DD.');
  }
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    throw invalido('fecha no es válida.');
  }
  return valor;
};

export const parsePlan = (body: Record<string, unknown>): string => {
  const plan = texto(body.membresia, 'membresia', 20);
  if (!PLANES.includes(plan)) throw invalido('membresia no es válida.');
  return plan;
};
