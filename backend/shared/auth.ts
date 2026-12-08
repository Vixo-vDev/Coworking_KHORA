import { HttpError } from './http.ts';

export type Grupo = 'miembro' | 'admin' | 'finanzas';

export interface Actor {
  sub: string;
  email: string;
  nombre: string;
  grupos: Grupo[];
}

const GRUPOS: Grupo[] = ['miembro', 'admin', 'finanzas'];
// Cognito emite sub con bits de variante fuera del RFC, así que solo se valida el formato.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// HTTP API entrega el claim como texto: "[admin miembro]".
export const parseGrupos = (raw: unknown): Grupo[] => {
  const values = Array.isArray(raw)
    ? raw.map(String)
    : typeof raw === 'string'
      ? raw.replace(/[[\]"]/g, '').split(/[\s,]+/)
      : [];
  return GRUPOS.filter((grupo) => values.includes(grupo));
};

export const getActor = (claims: Record<string, unknown> | undefined): Actor => {
  const sub = claims?.sub;
  if (typeof sub !== 'string' || !UUID.test(sub) || claims?.token_use !== 'id') {
    throw new HttpError(401, 'NO_AUTENTICADO', 'Token inválido.');
  }
  const grupos = parseGrupos(claims['cognito:groups']);
  if (grupos.length === 0) throw new HttpError(403, 'SIN_ROL', 'La cuenta no tiene un rol asignado.');

  const email = typeof claims.email === 'string' ? claims.email : '';
  const nombre = typeof claims.name === 'string' && claims.name ? claims.name : email.split('@')[0];
  return { sub, email, nombre: nombre || 'Usuario', grupos };
};

export const requireGrupo = (actor: Actor, ...permitidos: Grupo[]) => {
  if (!actor.grupos.some((grupo) => permitidos.includes(grupo))) {
    throw new HttpError(403, 'SIN_PERMISO', 'Tu rol no permite esta operación.');
  }
};

export const isUuid = (value: string) => UUID.test(value);
