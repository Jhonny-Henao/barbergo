# BarberGo · Lista de pendientes
Última actualización: 15 dic 2026 (v0.7). Leyenda: ✅ hecho y probado · 🟡 hecho, falta probarlo con Supabase real o en celular · ⬜ falta.

## Hecho
- ✅ Base de datos con seguridad por barbería, liquidaciones, límite de intentos y cobro automático (migraciones 001 a 004, probadas en PostgreSQL)
- ✅ Login por rol, panel del superadmin, panel del admin, agenda del barbero
- ✅ Despliegue en Vercel con Supabase
- 🟡 Reserva del cliente (barbero con foto, servicio, día, hora), "Mis citas", "Lo de siempre", calendario y cómo llegar
- 🟡 Cobro automático al terminar la cita, con corrección (no asistió, otro medio de pago, propina)
- 🟡 Liquidaciones, gastos, clientes, reporte CSV, reprogramar, pasar cita a otro barbero
- 🟡 Fotos de barberos y logo, Mi barbería
- 🟡 Cambio de contraseñas (superadmin a admin, admin a sus barberos)
- 🟡 Avisos al barbero (funcionan en computador; iPhone pendiente de confirmar)
- ✅ Next.js 16.5.2 (publicado el 15 dic 2026, línea anunciada para el parche de seguridad)

## Falta, en orden
1. ⬜ Confirmar avisos en iPhone (Safari → Agregar a inicio → abrir desde el ícono → Activar avisos)
2. ⬜ Probar con Supabase real: subir foto, reserva completa, cobro automático, liquidar
3. ⬜ Precio distinto por barbero en un mismo servicio (hoy se crea el servicio repetido)
4. ⬜ Cuenta del cliente para ver sus citas en cualquier celular (código por WhatsApp o SMS: tiene costo)
5. ⬜ WhatsApp Cloud API: aviso automático al barbero y recordatorio al cliente (desde 1 ene 2027 la utilidad en Colombia cuesta US$0,002)
6. ⬜ Recordatorio al cliente antes de la cita
7. ⬜ Estadísticas más completas (horas pico, clientes que no vuelven, comparativo entre meses)
8. ⬜ Alertas de vencimiento de la suscripción (revisar que se vean bien) y plan por barbería
9. ⬜ Suspensión de una barbería reforzada en la base de datos (hoy se controla en la app)

## Antes de cobrar a la primera barbería
- ⬜ Proyecto `barbergo-prod` aparte en Supabase (Pro, con respaldos) y Vercel Pro o Hostinger
- ⬜ Antibot Cloudflare Turnstile activado
- ⬜ Revisión legal de `/privacidad` y términos del servicio
- ⬜ Dominio barbergo.co y marca (consulta en la SIC)
- ⬜ Piloto con una barbería real

## Decisiones tuyas pendientes
- ¿Porcentaje por barbero, arriendo de silla o ambos? (hoy: porcentaje)
- ¿Planes de $29.900, $59.900 y $99.900?
- ¿Qué barbería hará el piloto?
