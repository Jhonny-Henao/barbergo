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

## Estado (13 dic 2026, v0.2)
**Probado por Jhonny con Supabase real (v1):** login, superadmin y creación de la primera barbería.
**Probado aquí:** compila; 6 pruebas de lógica; migraciones 001 y 002 en PostgreSQL 16; diseño revisado con datos de ejemplo.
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
| Restablecer la contraseña de otro usuario | ⬜ (por ahora desde Supabase → Authentication) |
| PWA, notificaciones push, WhatsApp API | ⬜ |
| Antiabuso (Turnstile y límite por IP) | ⬜ **obligatorio antes de publicar** |
| Política de privacidad publicada | ⬜ **obligatorio antes de publicar** |
