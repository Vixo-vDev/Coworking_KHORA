#Proyecto
Reservación de salas en un coworking: Sistema de coworking que gestiona reservaciones de salas y cobros en módulos separados.
Para coworkings y sus usuarios; evita conflictos de horario y centraliza cargos y pagos.
La primera versión administra espacios, salas, horarios, usuarios y reservas sin traslapes; genera facturas mensuales y consulta estados de cuenta.
No incluye pagos en línea, cancelaciones automatizadas, reportes avanzados ni integración con sistemas externos.
Funciona si bloquea reservas traslapadas, emite correctamente las facturas mensuales y muestra saldos y movimientos correctos por usuario. Ver PRD.md
#Stack
[React, NextJS y Base de datos A: RDS PostgreSQL, Base de datos B: DynamoDB]
#Reglas
- Un objetivo por cambio
- Antes de editar: plan y archivos
- Sin librerías nuevas sin preguntar
- Nunca claves ni tokens en el código
- Al terminar: qué cambió y cómo probarlo
