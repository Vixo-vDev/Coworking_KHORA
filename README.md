# ReservaHub (KHORA Coworking Spaces)

Plataforma en AWS para reservar salas de un coworking sin traslapes y llevar la
facturación de membresías en un módulo aislado. Requisitos en [docs/PRD.md](docs/PRD.md).

## Estructura

```
frontend/   React + Vite + TypeScript (se publicará en S3 + CloudFront)
docs/       PRD, reglas del agente y guía de diseño
```

backend/    fn-operativa (RDS), fn-financiera (DynamoDB) y fn-migracion (aplica db/)
db/         schema.sql y seed.sql de PostgreSQL
template.yaml  S3, CloudFront, Cognito, HTTP API, RDS, DynamoDB, EventBridge y Lambdas

Los módulos solo se comunican por EventBridge. DynamoDB sigue activo y conserva sus
datos cuando RDS está apagado.

Las pantallas leen y guardan datos reales mediante la API. Con RDS apagado, reservas,
espacios y miembros muestran un aviso, y finanzas sigue disponible.

## Base operativa (encender y apagar)

RDS cobra mientras exista. **Apagar elimina la base y sus datos.** No uses "Detener"
en la consola: los endpoints privados seguirían cobrando. Desde la raíz del proyecto:

```
cd backend; npm install; npm run build; cd ..

# Encender (true) o apagar (false)
sam deploy --template-file template.yaml --stack-name reservahub-frontend-dev --region us-east-2 --resolve-s3 --capabilities CAPABILITY_IAM --parameter-overrides Stage=dev BaseActiva=false --no-confirm-changeset

# Después de encender, cargar esquema y datos iniciales
aws lambda invoke --function-name reservahub-migracion-dev --cli-read-timeout 90 --payload "{}" --cli-binary-format raw-in-base64-out salida.json
```

Se usa conexión directa a RDS porque el plan gratuito de AWS no permite RDS Proxy.
Pruebas del backend: `cd backend; npm run lint; npm test`.

## Frontend

Requisito: Node.js 20 o superior.

```
cd frontend
npm install
npm run dev      # http://localhost:3000
npm run lint     # revisión de tipos con TypeScript
npm run build    # genera frontend/dist/
npm run preview  # sirve el build localmente
```

El login usa Cognito y el rol sale del grupo del usuario (`miembro`, `admin` o
`finanzas`). Copia `.env.example` a `.env.local` con los Outputs del stack.

Rutas: `/` landing, `/acceso` entrada y `/app` panel. El login es propio y usa
Cognito con SRP mediante `aws-amplify`: la sesión vive en `sessionStorage` y se
borra al cerrar la pestaña.

### Cuentas

Cualquier persona se registra en `/registro` con nombre, apellidos y correo, y confirma
el correo con un código. `fn-registro` valida el nombre en el servidor, le da formato y
asigna el grupo `miembro`. No se piden identificaciones oficiales. Sin membresía, una
cuenta puede tener hasta 3 reservas futuras activas.

`admin` y `finanzas` nunca se asignan desde el navegador:

```
aws cognito-idp admin-add-user-to-group --user-pool-id <id> --username correo@ejemplo.com --group-name admin
```

Corregir un nombre o desactivar una cuenta:

```
aws cognito-idp admin-update-user-attributes --user-pool-id <id> --username correo@ejemplo.com --user-attributes "Name=name,Value=Nombre Apellido" "Name=given_name,Value=Nombre" "Name=family_name,Value=Apellido"
aws cognito-idp admin-disable-user --user-pool-id <id> --username correo@ejemplo.com
```

El cambio de nombre se ve cuando la persona vuelve a iniciar sesión.
