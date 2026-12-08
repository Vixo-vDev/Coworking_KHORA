/// <reference types="vite/client" />
import { obtenerIdToken } from '../auth/cognito';

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  status: number;
  codigo: string;

  constructor(status: number, codigo: string, mensaje: string) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
  }
}

interface Opciones {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH';
  body?: unknown;
}

export const api = async <T>(ruta: string, { method = 'GET', body }: Opciones = {}): Promise<T> => {
  const token = await obtenerIdToken();
  if (!token) throw new ApiError(401, 'NO_AUTENTICADO', 'Tu sesión expiró. Inicia sesión de nuevo.');

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'SIN_CONEXION', 'No hay conexión con el servidor. Intenta de nuevo.');
  }

  // La API responde 501 mientras la base operativa está apagada.
  if (respuesta.status === 501) {
    throw new ApiError(501, 'SERVICIO_APAGADO', 'El módulo de reservas está apagado por ahora.');
  }

  const texto = await respuesta.text();
  let datos: unknown = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    const error = (datos ?? {}) as { error?: string; mensaje?: string };
    throw new ApiError(
      respuesta.status,
      error.error ?? 'ERROR',
      error.mensaje ?? 'No se pudo completar la operación. Intenta de nuevo.',
    );
  }
  return datos as T;
};

export const mensajeApi = (error: unknown) =>
  error instanceof ApiError ? error.message : 'No se pudo completar la operación. Intenta de nuevo.';

export const estaApagado = (error: unknown) =>
  error instanceof ApiError && error.codigo === 'SERVICIO_APAGADO';
