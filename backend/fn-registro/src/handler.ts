import {
  AdminAddUserToGroupCommand,
  AdminUpdateUserAttributesCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import { formatearNombre, validarNombreCompleto } from './nombres.ts';

interface EventoCognito {
  triggerSource: string;
  userPoolId: string;
  userName: string;
  request: { userAttributes: Record<string, string> };
  response: Record<string, unknown>;
}

const GRUPO_INICIAL = 'miembro';
const cognito = new CognitoIdentityProviderClient({});

const validarRegistro = (event: EventoCognito) => {
  const { given_name: nombres, family_name: apellidos } = event.request.userAttributes;
  const error = validarNombreCompleto(nombres, apellidos);
  // Cognito devuelve este texto al cliente, que muestra solo el mensaje.
  if (error) throw new Error(`NOMBRE_INVALIDO: ${error}.`);
};

const completarCuenta = async (event: EventoCognito) => {
  const { given_name: nombres, family_name: apellidos } = event.request.userAttributes;
  const nombre = formatearNombre(nombres, apellidos);
  const base = { UserPoolId: event.userPoolId, Username: event.userName };
  await cognito.send(
    new AdminUpdateUserAttributesCommand({
      ...base,
      UserAttributes: [
        { Name: 'given_name', Value: nombre.nombres },
        { Name: 'family_name', Value: nombre.apellidos },
        { Name: 'name', Value: nombre.completo },
      ],
    }),
  );
  await cognito.send(new AdminAddUserToGroupCommand({ ...base, GroupName: GRUPO_INICIAL }));
};

export const handler = async (event: EventoCognito) => {
  // Las cuentas creadas por un administrador y la recuperación de contraseña no pasan por aquí.
  if (event.triggerSource === 'PreSignUp_SignUp') validarRegistro(event);
  if (event.triggerSource === 'PostConfirmation_ConfirmSignUp') await completarCuenta(event);
  return event;
};
