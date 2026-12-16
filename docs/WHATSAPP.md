# WhatsApp para BarberGo: plan
Estado: **solo plan**, todavía no hay código de WhatsApp. Cifras del 15 de diciembre de 2026; confírmalas en Meta al crear la cuenta.

## Cómo funciona lo que hace Beunik
Beunik tiene **un solo número de WhatsApp de empresa** ("Beunik PRO") que envía los mensajes de todas las barberías. El nombre de la
barbería va dentro del texto. Eso es la **WhatsApp Business Platform (Cloud API)** de Meta. Para BarberGo sería igual:
un número "BarberGo" que escribe a nombre de cada barbería.

No es la app de WhatsApp Business del celular. Esa sirve para atender a mano (y para que cada barbería ponga una respuesta
automática con su link, gratis); no permite enviar mensajes automáticos desde un sistema.

## Los mensajes (propuesta, a partir de los de Beunik)
Cada uno es una **plantilla de categoría "Utilidad"** que Meta debe aprobar antes de usarla.
1. **Reserva confirmada (al cliente):** "Hola {{nombre}}, tu cita en {{barbería}} quedó reservada. Servicio: {{servicio}} · Barbero: {{barbero}} · {{día}} a las {{hora}}. Si necesitas cambiarla: {{link}}"
2. **Recordatorio (al cliente), con botones "Confirmo asistencia" y "No podré ir".** Si responde, el sistema contesta "✅ Tu cita ha sido confirmada" (ese texto es gratis porque el cliente acaba de escribir).
3. **Aviso al barbero:** "Nueva reserva: {{cliente}}, {{servicio}}, {{día}} a las {{hora}}." También para reprogramaciones y cancelaciones.
4. **Cancelada por el cliente (al barbero y confirmación al cliente).**

El aviso al barbero por la app (push) ya existe y es gratis; el de WhatsApp sería opcional por barbero.

## Qué tienes que crear tú (en este orden)
1. **Una línea nueva (SIM)** solo para BarberGo, que no esté usada en WhatsApp. Es lo más simple: ese número lo usa el sistema.
2. **Cuenta de Meta Business** (business.facebook.com) a tu nombre o al de tu empresa, y **verificar el negocio** (pide documentos, como RUT o
   cámara de comercio). Sin verificar, Meta limita cuántos destinatarios nuevos puedes alcanzar por día; para un piloto suele alcanzar.
3. **Una app en developers.facebook.com** (tipo Business) con el producto WhatsApp. Ahí Meta te da un **número de prueba** gratis para
   ensayar antes de poner el tuyo. Anota: el ID del número, el ID de la cuenta de WhatsApp Business, un **token permanente** (usuario del
   sistema) y una clave para el webhook. **Esas claves no se pegan en el chat**: van en Vercel como variables de entorno.
4. **Registrar el número** y el nombre visible ("BarberGo"). Meta revisa el nombre.
5. **Crear y enviar a aprobación** las plantillas de arriba (puedo darte los textos exactos). Suele tardar de minutos a un par de días.

## Costos (Meta cobra por cada plantilla entregada)
Desde el 1 de julio de 2025 Meta cobra por mensaje, según la categoría y el país del destinatario ([precios de Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)):
- Mensajes normales dentro de las 24 horas siguientes a que el cliente te escribió: **gratis**.
- Plantilla de **utilidad**: cerca de **COP 3** por mensaje en Colombia, según [esta tabla de tarifas](https://www.useinvent.com/whatsapp-pricing/colombia) (vigente desde el 1 oct 2026). Si se envía dentro de una ventana de 24 horas abierta, no se cobra.
- Plantilla de **marketing** (promociones): cerca de **COP 46**. No la usaremos.
- Meta solo puede cambiar tarifas el 1 de enero, abril, julio y octubre, avisando con un mes de anticipación. Para el 1 de enero de 2027 no encontré ningún cambio anunciado.

Cuenta de ejemplo: 3 o 4 mensajes por cita × 500 citas al mes ≈ 2.000 mensajes ≈ **COP 6.000 al mes por barbería**. Es poco: se puede incluir en el plan.
Hay que verificar la tarifa exacta en la tabla oficial de Meta (en pesos) al crear la cuenta.

## Lo que se necesita del lado del sistema (lo programo cuando tengas el número de prueba)
- Enviar mensajes con la cola que ya existe (`mensajes_salientes`) y reintentar si fallan.
- Una ruta `/api/whatsapp` (webhook) que reciba los botones "Confirmo asistencia" / "No podré ir" y los estados de entrega.
- Consentimiento: agregar en la reserva "Acepto recibir mensajes de WhatsApp sobre mi cita". Y un modo "no escribirme más".
- Recordatorios: el cron gratis de Vercel corre **una vez al día**; sirve para "recordatorio la mañana de la cita o el día anterior". Para
  "2 horas antes" hace falta Vercel Pro (cron cada minuto).
- Ajustes por barbería: encender o apagar cada mensaje.

## Alternativas
- **Un proveedor intermedio** (Twilio, 360dialog y otros): configuración más guiada, pero cobran mensualidad además de Meta.
- **WhatsApp Web no oficial** (librerías que "manejan" tu WhatsApp): no se usan. Meta bloquea esos números y podrías perder la línea.

## Recomendación
1. Piloto con los avisos al barbero por la app (ya funcionan) y el link que cada barbería comparte desde su propio WhatsApp.
2. En paralelo, hacer los pasos 1 a 3 de arriba (SIM, cuenta de Meta, app con número de prueba).
3. Cuando tengas el número de prueba, programo el envío y pruebas con tu celular antes de pedir las plantillas reales.
