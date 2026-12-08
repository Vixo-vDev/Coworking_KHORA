import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyStructuredResultV2,
} from 'aws-lambda';
import { getActor, isUuid, requireGrupo } from '../../shared/auth.ts';
import type { Actor } from '../../shared/auth.ts';
import { HttpError, json, parseBody } from '../../shared/http.ts';
import {
  estadoDeCuenta,
  guardarConfig,
  guardarDatosFiscales,
  leerConfig,
  leerDatosFiscales,
  listarFacturas,
  listarPagos,
  listarPerfiles,
  registrarPago,
  resumenUsuarios,
} from './cuentas.ts';
import { procesarEvento } from './eventos.ts';
import type { EventoOperativo } from './eventos.ts';
import { ejecutarCorteAutomatico, generarFacturas, previsualizarFacturas } from './facturas.ts';
import { parseConfig, parseFiscales, parsePago, parsePeriodo } from './validar.ts';

type HttpEvent = APIGatewayProxyEventV2WithJWTAuthorizer;

const cuerpo = (event: HttpEvent) => parseBody(event.body, event.isBase64Encoded);

const route = async (event: HttpEvent, actor: Actor): Promise<APIGatewayProxyStructuredResultV2> => {
  const method = event.requestContext.http.method;
  const segments = event.rawPath.split('/').filter(Boolean).map(decodeURIComponent);
  if (segments[0] !== 'finanzas') throw new HttpError(404, 'RUTA_NO_ENCONTRADA', 'La ruta no existe.');
  const path = segments.slice(1).join('/');

  if (method === 'GET' && path === 'estado-cuenta') {
    requireGrupo(actor, 'miembro');
    return json(200, await estadoDeCuenta(actor.sub));
  }
  if (method === 'GET' && segments[1] === 'estado-cuenta' && segments.length === 3) {
    requireGrupo(actor, 'finanzas');
    if (!isUuid(segments[2])) throw new HttpError(404, 'NO_ENCONTRADO', 'El usuario no existe.');
    return json(200, await estadoDeCuenta(segments[2]));
  }
  if (method === 'GET' && path === 'usuarios') {
    requireGrupo(actor, 'finanzas');
    return json(200, await resumenUsuarios());
  }
  if (method === 'GET' && path === 'pagos') {
    requireGrupo(actor, 'finanzas');
    return json(200, await listarPagos());
  }
  if (method === 'GET' && path === 'facturas/previsualizar') {
    requireGrupo(actor, 'finanzas');
    return json(200, await previsualizarFacturas(parsePeriodo({ periodo: event.queryStringParameters?.periodo })));
  }
  if (method === 'POST' && path === 'pagos') {
    requireGrupo(actor, 'finanzas');
    return json(201, await registrarPago(parsePago(cuerpo(event)), actor.sub, actor.nombre));
  }
  if (method === 'GET' && path === 'facturas') {
    requireGrupo(actor, 'miembro', 'finanzas');
    if (actor.grupos.includes('finanzas')) {
      const perfiles = await listarPerfiles();
      return json(200, await listarFacturas(perfiles.map((perfil) => perfil.id_usuario)));
    }
    return json(200, await listarFacturas([actor.sub]));
  }
  if (method === 'POST' && path === 'facturas/generar') {
    requireGrupo(actor, 'finanzas');
    return json(200, await generarFacturas(parsePeriodo(cuerpo(event))));
  }
  if (path === 'configuracion' && method === 'GET') {
    requireGrupo(actor, 'finanzas');
    return json(200, await leerConfig());
  }
  if (path === 'configuracion' && method === 'PUT') {
    requireGrupo(actor, 'finanzas');
    return json(200, await guardarConfig(parseConfig(cuerpo(event))));
  }
  if (path === 'datos-fiscales' && method === 'GET') {
    requireGrupo(actor, 'miembro');
    return json(200, await leerDatosFiscales(actor.sub));
  }
  if (path === 'datos-fiscales' && method === 'PUT') {
    requireGrupo(actor, 'miembro');
    return json(200, await guardarDatosFiscales(actor.sub, parseFiscales(cuerpo(event))));
  }
  throw new HttpError(404, 'RUTA_NO_ENCONTRADA', 'La ruta no existe.');
};

const atenderHttp = async (event: HttpEvent) => {
  try {
    const actor = getActor(event.requestContext?.authorizer?.jwt?.claims);
    return await route(event, actor);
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

export const handler = async (event: unknown) => {
  const origen = event as { source?: string; 'detail-type'?: string; requestContext?: unknown };
  if (origen.source === 'reservahub.operativa') {
    await procesarEvento(event as EventoOperativo);
    return { ok: true };
  }
  if (origen.source === 'aws.events' && origen['detail-type'] === 'Scheduled Event') {
    return ejecutarCorteAutomatico();
  }
  if (origen.requestContext) return atenderHttp(event as HttpEvent);
  throw new Error('Origen de evento no soportado.');
};
