import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { getActor, isUuid, requireGrupo } from '../../shared/auth.ts';
import type { Actor } from '../../shared/auth.ts';
import {
  actualizarEspacio,
  asignarMembresia,
  consultarDisponibilidad,
  crearEspacio,
  listarEspacios,
  listarExtras,
  listarUsuarios,
  obtenerPerfil,
  renovarCreditos,
} from './catalogo.ts';
import { publicarPendientes, publicarSinInterrumpir } from './eventos.ts';
import { HttpError, json, parseBody } from '../../shared/http.ts';
import { cancelarReserva, crearReserva, listarReservas } from './reservas.ts';
import { parseEspacio, parseFecha, parsePlan, parseReserva } from './validar.ts';

type Event = APIGatewayProxyEventV2WithJWTAuthorizer;

const body = (event: Event) => parseBody(event.body, event.isBase64Encoded);

const uuidOr404 = (value: string) => {
  if (!isUuid(value)) throw new HttpError(404, 'NO_ENCONTRADO', 'El recurso no existe.');
  return value;
};

const route = async (event: Event, actor: Actor): Promise<APIGatewayProxyStructuredResultV2> => {
  const method = event.requestContext.http.method;
  const segments = event.rawPath.split('/').filter(Boolean).map(decodeURIComponent);
  const path = segments.join('/');

  if (method === 'GET' && path === 'me') return json(200, await obtenerPerfil(actor));
  if (method === 'GET' && path === 'espacios') return json(200, await listarEspacios());
  if (method === 'GET' && path === 'extras') return json(200, await listarExtras());

  if (method === 'POST' && path === 'espacios') {
    requireGrupo(actor, 'admin');
    return json(201, await crearEspacio(parseEspacio(body(event))));
  }
  if (method === 'PUT' && segments[0] === 'espacios' && segments.length === 2) {
    requireGrupo(actor, 'admin');
    return json(200, await actualizarEspacio(segments[1], parseEspacio(body(event))));
  }

  if (method === 'GET' && segments[0] === 'espacios' && segments[2] === 'disponibilidad' && segments.length === 3) {
    requireGrupo(actor, 'miembro', 'admin');
    return json(200, await consultarDisponibilidad(segments[1], parseFecha(event.queryStringParameters?.fecha)));
  }

  if (method === 'GET' && path === 'usuarios') {
    requireGrupo(actor, 'admin');
    return json(200, await listarUsuarios());
  }

  if (method === 'GET' && path === 'reservas') {
    requireGrupo(actor, 'miembro', 'admin');
    return json(200, await listarReservas(actor));
  }
  if (method === 'POST' && path === 'reservas') {
    requireGrupo(actor, 'miembro');
    return json(201, await crearReserva(actor, parseReserva(body(event))));
  }
  if (method === 'PATCH' && segments[0] === 'reservas' && segments[2] === 'cancelar' && segments.length === 3) {
    requireGrupo(actor, 'miembro', 'admin');
    return json(200, await cancelarReserva(actor, uuidOr404(segments[1])));
  }

  if (method === 'PATCH' && segments[0] === 'usuarios' && segments[2] === 'membresia' && segments.length === 3) {
    requireGrupo(actor, 'admin');
    return json(200, await asignarMembresia(uuidOr404(segments[1]), parsePlan(body(event))));
  }

  throw new HttpError(404, 'RUTA_NO_ENCONTRADA', 'La ruta no existe.');
};

const esProgramado = (event: unknown) => {
  const origen = event as { source?: string; 'detail-type'?: string };
  return origen.source === 'aws.events' && origen['detail-type'] === 'Scheduled Event';
};

export const handler = async (event: Event): Promise<APIGatewayProxyStructuredResultV2> => {
  // Entrada fija de la regla mensual; una petición HTTP siempre trae requestContext.
  if (!event.requestContext && (event as unknown as { accion?: string }).accion === 'renovar-creditos') {
    return json(200, await renovarCreditos());
  }

  if (esProgramado(event)) {
    await publicarPendientes();
    return json(200, { ok: true });
  }

  try {
    const actor = getActor(event.requestContext?.authorizer?.jwt?.claims);
    const respuesta = await route(event, actor);
    if (event.requestContext.http.method !== 'GET') await publicarSinInterrumpir();
    return respuesta;
  } catch (error) {
    if (error instanceof HttpError) {
      return json(error.status, { error: error.code, mensaje: error.message });
    }
    if (error instanceof URIError) {
      return json(400, { error: 'RUTA_INVALIDA', mensaje: 'La ruta no es válida.' });
    }
    console.error('Error no controlado', (error as Error).name, (error as Error).message);
    return json(500, { error: 'ERROR_INTERNO', mensaje: 'Ocurrió un error interno.' });
  }
};
