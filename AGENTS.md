# Proyecto
ReservaHub: plataforma en AWS para reservar salas de un coworking sin traslapes
y llevar la facturación de membresías en un módulo aislado. Ver PRD.md
Roles: miembro, admin (recepción), finanzas.
Carpetas: frontend/, backend/fn-operativa/, backend/fn-financiera/, db/, template.yaml

# Stack
- Lenguaje: TypeScript en todo el proyecto (frontend y backend)
- Frontend: React + Vite en S3 + CloudFront
- Auth: Amazon Cognito (grupos miembro, admin, finanzas; id_usuario = sub)
- API: API Gateway + 2 Lambda en Node.js 20: fn-operativa y fn-financiera
- Base A (operativo): RDS PostgreSQL + RDS Proxy, con el driver pg
- Base B (financiero): DynamoDB, con AWS SDK v3
- Apoyo: EventBridge, Secrets Manager, CloudWatch. Infraestructura con AWS SAM

# Reglas
- Un objetivo por cambio
- Antes de editar: plan y archivos
- Sin librerías nuevas sin preguntar
- Nunca claves ni tokens en el código; las variables de entorno solo guardan
  el ARN del secreto y los nombres de tablas
- Al terminar: qué cambió y cómo probarlo

# Reglas de ReservaHub
- fn-operativa solo toca RDS; fn-financiera solo toca DynamoDB. Nunca cruzar
- Los módulos solo se comunican por eventos (EventBridge)
- Traslapes: los rechaza la restricción EXCLUDE sin_traslape; la API responde 409
- Fechas en UTC (TIMESTAMPTZ); convertir a la zona de la sede solo al mostrar
- Movimientos contables: solo inserción, nunca editar ni borrar
- Facturas idempotentes: attribute_not_exists + TransactWriteItems
- IAM de mínimo privilegio; validar rol y sub del token en cada ruta
- Primera versión sin CFDI ni pasarela de pagos: los pagos solo se registran
- Horas extra: se cobran por horas reservadas confirmadas; las canceladas no cuentan

# Comandos
- Frontend: npm install, npm run dev, npm run build
- Backend: sam build, sam local invoke, sam deploy --guided
- Pruebas: npm test
- Base A: psql -f db/schema.sql
