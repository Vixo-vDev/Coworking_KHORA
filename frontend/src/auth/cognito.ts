/// <reference types="vite/client" />
import { AppGroup } from '../types';

const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID as string | undefined;
const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID as string | undefined;

const VALID_GROUPS: AppGroup[] = ['miembro', 'admin', 'finanzas'];

const TABS_BY_GROUP: Record<AppGroup, string[]> = {
  miembro: ['dashboard', 'catalog', 'statement'],
  admin: ['staff_calendar', 'staff_members', 'staff_spaces'],
  finanzas: ['staff_payments', 'staff_billing'],
};

export interface AuthSession {
  sub: string;
  email: string;
  nombre: string;
  groups: AppGroup[];
  expiresAt: number;
}

export type PasoAcceso = 'listo' | 'nueva-contrasena' | 'recuperar';

export const isAuthConfigured = Boolean(userPoolId && clientId);

export const allowedTabs = (groups: AppGroup[]): string[] =>
  Array.from(new Set(groups.flatMap((group) => TABS_BY_GROUP[group])));

const decodeSession = (idToken: string): AuthSession | null => {
  try {
    const encoded = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    const expiresAt = Number(claims.exp) * 1000;
    if (!claims.sub || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

    const tokenGroups: unknown[] = Array.isArray(claims['cognito:groups'])
      ? claims['cognito:groups']
      : [];
    return {
      sub: claims.sub,
      email: claims.email ?? '',
      nombre: typeof claims.name === 'string' ? claims.name.trim() : '',
      groups: VALID_GROUPS.filter((group) => tokenGroups.includes(group)),
      expiresAt,
    };
  } catch {
    return null;
  }
};

/** Lee la sesión sin cargar Amplify, para que la landing siga siendo ligera. */
export const readStoredSession = (): AuthSession | null => {
  if (!clientId) return null;
  const prefijo = `CognitoIdentityServiceProvider.${clientId}.`;
  for (let i = 0; i < sessionStorage.length; i += 1) {
    const clave = sessionStorage.key(i);
    if (clave?.startsWith(prefijo) && clave.endsWith('.idToken')) {
      const token = sessionStorage.getItem(clave);
      return token ? decodeSession(token) : null;
    }
  }
  return null;
};

let modulo: ReturnType<typeof cargarAmplify> | undefined;

async function cargarAmplify() {
  const [{ Amplify }, { cognitoUserPoolsTokenProvider }, auth, { sessionStorage: almacen }] =
    await Promise.all([
      import('aws-amplify'),
      import('aws-amplify/auth/cognito'),
      import('aws-amplify/auth'),
      import('aws-amplify/utils'),
    ]);
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: userPoolId as string,
        userPoolClientId: clientId as string,
        loginWith: { email: true },
      },
    },
  });
  // La sesión vive solo en esta pestaña.
  cognitoUserPoolsTokenProvider.setKeyValueStorage(almacen);
  return auth;
}

const amplify = () => {
  modulo ??= cargarAmplify().catch((error) => {
    modulo = undefined;
    throw error;
  });
  return modulo;
};

const sesionActual = async (forceRefresh = false) => {
  const auth = await amplify();
  const { tokens } = await auth.fetchAuthSession({ forceRefresh });
  const idToken = tokens?.idToken?.toString();
  return idToken ? decodeSession(idToken) : null;
};

/** Token vigente para la API; Amplify lo renueva si ya expiró. */
export const obtenerIdToken = async () => {
  const auth = await amplify();
  const { tokens } = await auth.fetchAuthSession();
  return tokens?.idToken?.toString() ?? null;
};

export const restaurarSesion = async () => {
  try {
    return await sesionActual();
  } catch {
    return null;
  }
};

export const renovarSesion = async () => {
  try {
    return await sesionActual(true);
  } catch {
    return null;
  }
};

const interpretarPaso = (paso: string): PasoAcceso => {
  if (paso === 'DONE') return 'listo';
  if (paso === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') return 'nueva-contrasena';
  if (paso === 'RESET_PASSWORD') return 'recuperar';
  throw new Error('PasoNoSoportado');
};

export const iniciarSesion = async (email: string, password: string) => {
  const auth = await amplify();
  // Evita el error de "ya autenticado" si quedó una sesión vencida.
  await auth.signOut().catch(() => undefined);
  const { nextStep } = await auth.signIn({ username: email.trim(), password });
  const paso = interpretarPaso(nextStep.signInStep);
  return { paso, session: paso === 'listo' ? await sesionActual() : null };
};

export const confirmarNuevaContrasena = async (password: string) => {
  const auth = await amplify();
  const { nextStep } = await auth.confirmSignIn({ challengeResponse: password });
  const paso = interpretarPaso(nextStep.signInStep);
  return { paso, session: paso === 'listo' ? await sesionActual() : null };
};

export const solicitarCodigo = async (email: string) => {
  const auth = await amplify();
  await auth.resetPassword({ username: email.trim() });
};

export const confirmarRecuperacion = async (email: string, codigo: string, password: string) => {
  const auth = await amplify();
  await auth.confirmResetPassword({
    username: email.trim(),
    confirmationCode: codigo.trim(),
    newPassword: password,
  });
};

export const cerrarSesion = async () => {
  const auth = await amplify();
  await auth.signOut().catch(() => undefined);
};

export const registrarCuenta = async (datos: {
  nombres: string;
  apellidos: string;
  email: string;
  password: string;
}) => {
  const auth = await amplify();
  await auth.signUp({
    username: datos.email.trim(),
    password: datos.password,
    options: {
      userAttributes: {
        email: datos.email.trim(),
        given_name: datos.nombres.trim(),
        family_name: datos.apellidos.trim(),
      },
    },
  });
};

export const confirmarRegistro = async (email: string, codigo: string) => {
  const auth = await amplify();
  await auth.confirmSignUp({ username: email.trim(), confirmationCode: codigo.trim() });
};

export const reenviarCodigo = async (email: string) => {
  const auth = await amplify();
  await auth.resendSignUpCode({ username: email.trim() });
};

export const validarContrasena = (password: string) => {
  if (password.length < 8) return 'Usa al menos 8 caracteres.';
  if (!/[a-z]/.test(password)) return 'Incluye al menos una minúscula.';
  if (!/[A-Z]/.test(password)) return 'Incluye al menos una mayúscula.';
  if (!/\d/.test(password)) return 'Incluye al menos un número.';
  return null;
};

export const mensajeDeError = (error: unknown) => {
  const { name = '', message = '' } = (error ?? {}) as { name?: string; message?: string };
  if (/attempts exceeded/i.test(message) || name === 'LimitExceededException' || name === 'TooManyRequestsException') {
    return 'Demasiados intentos. Espera unos minutos y vuelve a intentar.';
  }
  if (name === 'UserLambdaValidationException') {
    const nombre = /NOMBRE_INVALIDO: (.+?)\.?$/.exec(message);
    return nombre ? `${nombre[1]}.` : 'No se pudo crear la cuenta. Intenta de nuevo.';
  }
  if (['NotAuthorizedException', 'UserNotFoundException', 'UserNotConfirmedException'].includes(name)) {
    return 'Correo o contraseña incorrectos.';
  }
  if (name === 'InvalidPasswordException') {
    return 'La contraseña no cumple los requisitos: 8 caracteres, mayúscula, minúscula y número.';
  }
  if (name === 'CodeMismatchException') return 'El código no es correcto.';
  if (name === 'ExpiredCodeException') return 'El código expiró. Solicita uno nuevo.';
  if (name === 'NetworkError' || /network|failed to fetch/i.test(message)) {
    return 'No hay conexión con el servicio. Intenta de nuevo.';
  }
  return 'No se pudo completar la operación. Intenta de nuevo.';
};
