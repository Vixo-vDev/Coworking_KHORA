# Product Requirements Document (PRD): Sistema de Gestión para Coworking

## 1. Problema y Usuario
**Problema:** Los espacios de coworking enfrentan fricciones operativas al gestionar las reservaciones de sus salas y escritorios, lo que a menudo resulta en conflictos de horario (traslapes). Además, la gestión de cobranza y facturación suele estar desconectada de las reservas, dificultando el seguimiento de los saldos y cargos de los usuarios. 
**Usuarios:**
*   **Usuarios finales (Coworkers):** Personas o equipos que necesitan reservar espacios (24/7) de manera autónoma, ver las características de cada sala, agregar extras, y consultar sus estados de cuenta de forma transparente.
*   **Staff / Administradores:** Personal del coworking encargado de la gestión interna, registro manual de pagos, configuración de espacios, y ejecución (manual o automática) de la facturación mensual.

## 2. MVP (Producto Mínimo Viable)
**Qué SÍ incluye (In Scope):**
*   Aplicación web con diseño responsivo (accesible desde móvil y desktop).
*   Gestión de dos roles de usuario: Coworkers y Staff.
*   Motor de reservas 24/7 por fracciones de hora con prevención estricta de traslapes.
*   Visualización del catálogo de salas con sus características y capacidades.
*   Cálculo dinámico de tarifas en tiempo real basado en: tipo de espacio, extras solicitados, y membresía del usuario (según lógica del archivo *coworking_tarifas.md*, incluyendo el uso de créditos para escritorios).
*   Registro manual de pagos en el sistema por parte del administrador.
*   Módulo de facturación que calcula impuestos bajo la ley mexicana (**[SUPUESTO]** IVA del 16% y retenciones aplicables si es el caso) con fechas de corte configurables (ejecución manual o automática).
*   Generación y consulta de estados de cuenta detallados por usuario.

**Qué NO incluye (Out of Scope):**
*   Pasarelas de pago en línea (Stripe, PayPal, tarjetas de crédito, etc.).
*   Cancelaciones automatizadas con reglas de reembolso.
*   Reportes de analítica avanzada o dashboards de inteligencia de negocios (BI).
*   Integraciones con sistemas externos (Google Calendar, ERPs contables, control de accesos físico).
*   **[SUPUESTO]** Notificaciones push, por SMS o integraciones con WhatsApp para recordatorios de reserva.

## 3. Pantallas (UI/UX)
*   **Login / Registro:** Registro público con nombre, apellidos y correo verificado, sin apodos ni identificaciones oficiales. El rol inicial es miembro; admin y finanzas los asigna un administrador. Acceso diferenciado según el rol. **[SUPUESTO]** Incluye flujo básico de recuperación de contraseña por email.
*   **Dashboard Coworker:** Vista principal del usuario con sus próximas reservas, créditos restantes de su membresía y acceso rápido a su estado de cuenta.
*   **Catálogo y Reserva (Booking):** Flujo de selección de espacio donde se muestran las características, se eligen los horarios (fracciones de hora), se añaden "extras" y se muestra el desglose del precio final con descuentos aplicados.
*   **Estado de Cuenta (Coworker):** Historial de cargos por reservas/membresías, pagos registrados a favor y saldo actual. Opción para descargar facturas.
*   **Dashboard Staff / Admin:** Panel general operativo. **[SUPUESTO]** Incluye un calendario maestro visualizando la ocupación del día/semana.
*   **Gestión de Pagos (Admin):** Interfaz para buscar a un usuario y registrar un pago manual (indicando monto, fecha y método físico).
*   **Gestión de Espacios y Tarifas (Admin):** Pantalla para dar de alta/editar salas, características, precio base, extras y **[SUPUESTO]** desactivar espacios por mantenimiento.
*   **Módulo de Facturación (Admin):** Panel para configurar la fecha de corte, previsualizar cálculos de impuestos y lanzar el proceso batch de generación de facturas.

## 4. Datos (Modelos principales)
*   **Usuario:** ID, Nombre, Email, Rol (Admin/Coworker), Tipo de Membresía (Ninguna, Flex, Professional, Business), Créditos Disponibles (para escritorios), **[SUPUESTO]** Datos Fiscales (RFC, Razón Social, Régimen).
*   **Espacio (Sala/Escritorio):** ID, Nombre, Tipo (Basic, Medium, Premium, Individual, Escritorio), Capacidad máxima, Precio Base, Características (Lista), Estado (Activo/Inactivo).
*   **Extra / Adicional:** ID, Nombre, Costo Unitario, Tipo de cobro (por hora o por reserva).
*   **Reserva:** ID, ID_Usuario, ID_Espacio, Fecha_Hora_Inicio, Fecha_Hora_Fin, Lista de Extras, Subtotal, Descuento_Membresía, Total_Calculado, Estado (Confirmada, Cancelada).
*   **Transacción (Cargo/Pago):** ID, ID_Usuario, Tipo (Cargo por reserva / Cargo por membresía / Pago manual), Monto, Fecha, Descripción.
*   **Factura:** ID, ID_Usuario, Periodo, Subtotal, Impuestos_Calculados, Total, Estado (Generada, Pagada), Ruta_Archivo (PDF/XML).

## 5. Criterios de Aceptación
1.  **Prevención de Traslapes:** El sistema debe bloquear e impedir de forma absoluta que dos usuarios reserven el mismo espacio en un horario que se cruce, aunque sea por una fracción de hora.
2.  **Cálculo de Tarifas:** Al momento de cotizar una reserva, el sistema debe calcular el precio base, sumar los extras, y aplicar correctamente el descuento de membresía (5%, 10% o 15%) o el uso de créditos mensuales (según *coworking_tarifas.md*).
3.  **Facturación e Impuestos:** Las facturas generadas mensualmente (ya sea manual o por el trigger automático en la fecha de corte) deben incluir el cálculo exacto de impuestos según la legislación mexicana sobre el subtotal consumido.
4.  **Estados de Cuenta Correctos:** El saldo de un usuario debe reflejar exactamente la suma de todas sus reservas y cuotas de membresía (cargos) menos los pagos manuales ingresados por el staff.
5.  **Accesibilidad:** La aplicación debe ser completamente funcional tanto en pantallas de escritorio como en dispositivos móviles (responsive).

## 6. Riesgos
*   **[SUPUESTO] Zona Horaria (Timezones):** Al operar 24/7, existe el riesgo de confusión si los servidores y los usuarios no manejan adecuadamente la zona horaria local (UTC vs Hora del Centro de México), lo que podría causar falsos traslapes.
*   **Errores de captura en pagos manuales:** Dado que los pagos no están automatizados, existe el riesgo de que el staff ingrese montos incorrectos o asigne el pago al usuario equivocado, alterando el estado de cuenta.
*   **Consumo de Créditos No Sincronizado:** Complejidad técnica al descontar créditos de uso (ej. 6 créditos Flex) para los "Escritorios con computadora" y manejar qué ocurre si un usuario reserva excediendo su límite de créditos a mitad de un periodo.
*   **Reservas fantasma (No-shows sin pago):** Como no hay pasarela de pago para cobrar por adelantado, los usuarios podrían bloquear salas 24/7 e impedir que otros reserven, sin un compromiso económico inmediato. **[SUPUESTO]** Se recomienda agregar políticas operativas fuera del sistema para penalizar este comportamiento.