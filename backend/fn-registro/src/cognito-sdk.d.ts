// El SDK viene incluido en el runtime de Lambda; aquí solo se declara lo que se usa.
declare module '@aws-sdk/client-cognito-identity-provider' {
  interface BaseUsuario {
    UserPoolId: string;
    Username: string;
  }

  export class AdminUpdateUserAttributesCommand {
    constructor(input: BaseUsuario & { UserAttributes: { Name: string; Value: string }[] });
  }

  export class AdminAddUserToGroupCommand {
    constructor(input: BaseUsuario & { GroupName: string });
  }

  export class CognitoIdentityProviderClient {
    constructor(config: Record<string, unknown>);
    send(command: AdminUpdateUserAttributesCommand | AdminAddUserToGroupCommand): Promise<unknown>;
  }
}
