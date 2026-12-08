import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';

export interface DbSecret {
  username: string;
  password: string;
}

const client = new SecretsManagerClient({});

export const readDbSecret = async (secretArn: string): Promise<DbSecret> => {
  const { SecretString } = await client.send(new GetSecretValueCommand({ SecretId: secretArn }));
  if (!SecretString) throw new Error('El secreto de la base no tiene contenido.');
  const secret = JSON.parse(SecretString) as Partial<DbSecret>;
  if (!secret.username || !secret.password) {
    throw new Error('El secreto de la base está incompleto.');
  }
  return { username: secret.username, password: secret.password };
};

export const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name}.`);
  return value;
};
