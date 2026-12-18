# BarberGo
SaaS de reservas y gestión para barberías. Next.js 16 · JavaScript · Tailwind 4 · Supabase (PostgreSQL).

- Cómo instalar y publicar: [`docs/PASO_A_PASO.md`](docs/PASO_A_PASO.md)
- Cómo seguir en otro chat: [`CONTINUAR.md`](CONTINUAR.md)
- Producto, requerimientos y diagramas: `docs/BarberGo_Documentacion_v1.pdf`

## Comandos
`npm run dev` · `npm run build` · `npm test` · `npm run crear-superadmin`

## Mapa
```
src/app/login, panel      acceso y redirección por rol
src/app/super             admin principal
src/app/admin             admin de barbería
src/app/barbero           agenda del barbero
src/app/b/[slug]          reserva pública
src/app/cita/[token]      ver y cancelar la cita
src/lib                   reglas, disponibilidad, sesión, Supabase
supabase/migrations       base de datos (cambios nuevos = archivo nuevo 002_, 003_…)
tests                     pruebas de lógica y de base de datos
```

## Estado (15 dic 2026, v0.8)
**Probado por Jhonny con Supabase real (v1):** login, superadmin y creación de la primera barbería.
**Probado aquí:** compila; 6 pruebas de lógica; migraciones 001, 002 y 003 en PostgreSQL 16; diseño revisado con datos de ejemplo.
**Sin probar contra Supabase real:** todo lo demás.

| Módulo | Estado |
|---|---|
| Base de datos con seguridad por filas | ✅ probado localmente |
| Login y creación de barbería | ✅ probado (v1); rediseñado en v0.2 |
| Diseño con menú lateral, modo oscuro y claro | ✅ revisado |
| Superadmin: pagos, activar/desactivar, gráfica de recaudo | 🟡 |
| Resumen del admin con gráficas y ganancia neta | 🟡 |
| Barberos, servicios, horarios y bloqueos | 🟡 |
| Reserva pública y cancelación | 🟡 (reprogramar = cancelar y reservar) |
| Agenda, cobro, propina, cliente sin cita | 🟡 |
| Liquidaciones y adelantos (migración 002) | 🟡 reglas probadas en la base |
| Gastos, clientes con historial y notas | 🟡 |
| Cambiar la propia contraseña | 🟡 |
| Restablecer contraseña de admins y barberos | 🟡 |
| App instalable y avisos al barbero (push) | 🟡 sin probar en un celular |
| WhatsApp API | ⬜ |
| Límite de intentos al reservar (migración 003) | 🟡 probado en la base |
| Antibot Turnstile | 🟡 opcional, sin probar |
| Política de privacidad (`/privacidad`) | 🟡 borrador, falta revisión legal |
| Indicadores de carga (botones, menú y páginas) | 🟡 sin probar con Supabase real |
| Reprogramar la cita desde el link | 🟡 |
| Pasar una cita a otro barbero | 🟡 |
| Reporte mensual de citas (CSV para Excel) | 🟡 |
| Horas de reserva según la duración del servicio | 🟡 probado con pruebas automáticas |
| Reserva del cliente rediseñada (un solo recorrido, días sin cupo, "Lo de siempre") | 🟡 probada con datos de ejemplo |
| "Mis citas" en el celular del cliente | 🟡 |
| Fotos de barberos y logo de la barbería | 🟡 sin probar con Supabase real |
| Mi barbería (logo, dirección, link) | 🟡 |
| Agregar la cita al calendario y cómo llegar | 🟡 |
| Cobro automático al terminar la cita (migración 004) | 🟡 probado en la base |
| Corregir un cobro: no asistió, medio de pago, propina | 🟡 |
| Next.js 16.5.2 | ✅ |
| Superadmin: facturación por barbería, editar suscripción y datos, eliminar barbería (migración 005) | 🟡 probado en la base |
| Recordatorio de vencimiento 3 días antes y el día que vence (cron diario + aviso al celular) | 🟡 sin probar en Vercel |
| "Por cobrar" con mensaje de WhatsApp ya escrito | 🟡 |
| El cliente cambia o cancela su cita hasta que empieza | 🟡 regla probada |
| Precio distinto por barbero en un mismo servicio (migración 006) | 🟡 probado en la base |
| Login con nueva frase, arranque de 2,6 s, menú del celular con transición suave, cargas con esqueleto y barra de progreso | 🟡 probado en navegador |
| Pantalla de arranque de 4,5 s (se pinta de inmediato), campos de dinero con puntos (100.000), Por día paginado, Mi agenda con flechas de fecha, 60 min también a y media, límites de reserva por barbería y red, login con ilustración, botón "Enviar aviso" en Por cobrar, cierre de sesión por inactividad opcional (`INACTIVIDAD_HORAS`, apagado por defecto), avisos que se re-registran solos, día coloreado en citas, cobrado vs ganancia | 🟡 probado en navegador y con peticiones reales al servidor |
| Citas por día / por barbero / todas con filtros automáticos; editar y eliminar barberos; barberos por barbería en el superadmin; suspensión reforzada en la base (migración 008) | 🟡 probado en la base y con datos de ejemplo |
| Login con logo; citas del admin con filtros y paginación; índices (migración 007); fotos comprimidas; consultas más livianas | 🟡 probado en la base y con datos de ejemplo |

La lista completa de lo que falta está en [PENDIENTES.md](PENDIENTES.md).
