# Nota de relevo para el siguiente chat

**Cómo usarla:** adjunta `barbergo.zip` (la versión más reciente) y escribe:
> Lee CONTINUAR.md y README.md del zip y sigue con el siguiente paso pendiente.

## Contexto
- Dueño: Jhonny Alejandro Henao (Marinilla, Colombia), desarrollador que trabaja solo. Responder en español, claro y directo.
- Quiere algo **profesional, que funcione bien y sea estable**, sin adornos. Dejar siempre README y esta nota al día.
- Producto: SaaS para barberías. Roles: superadmin (Jhonny), admin de barbería, barbero; el cliente reserva sin cuenta.

## Decisiones tomadas
- Un solo proyecto Next.js 16 (App Router, JavaScript) + Tailwind 4 + Supabase. Despliegue en Hostinger (Node.js).
- Seguridad por filas en la base. La clave secreta solo en servidor y siempre tras validar permisos.
- Las citas no se borran: se cancelan. Precio y comisión se copian en cada cita.
- Comisión por porcentaje (supuesto, por confirmar). Planes propuestos $29.900 / $59.900 / $99.900 (por confirmar).
- Hora fija de Colombia (UTC-5) en el MVP. Máximo 2 citas activas por celular. Cancelar hasta 2 h antes.
- Cobro de suscripción manual (Nequi); 1 mes = 30 días; 3 días de gracia.

## Alojamiento (13 dic 2026)
Aún sin presupuesto para Hostinger: se ensaya en **Vercel Hobby** (solo pruebas, no comercial) con Supabase de pruebas.
Al cobrar: Vercel Pro o Hostinger. Guía en `docs/PASO_A_PASO.md`, secciones E y E2. El código va al repo privado `barbergo`.

## Diseño (pedido explícito de Jhonny)
No le gustó el diseño "suave". Referencia: dashboard oscuro con menú lateral, acento naranja, tarjetas y gráficas; con modo oscuro y claro.
Usar los tokens de `src/app/globals.css` y los componentes de `src/components/` (no colores sueltos).

## Dónde vamos (v0.4, 13 dic 2026)
Código en el repo privado `barbergo` de Jhonny (su GitHub no está conectado al chat: se le entregan los archivos
cambiados en un zip que descomprime sobre su carpeta, y él hace commit y push). Ver tabla del README.
v0.3: contraseñas, límite de intentos, `/privacidad` (requiere `003_seguridad.sql`).
v0.4: indicadores de carga, menos consultas de sesión, reprogramar, pasar cita, reporte CSV (sin migración nueva).
No se ha confirmado que haya aplicado 003 ni probado v0.3/v0.4.

## Siguiente paso, en orden
1. Corregir lo que reporte al probar.
2. Si sigue lento: confirmar que la región de funciones en Vercel coincide con la de Supabase, y que el proyecto usa
   claves JWT asimétricas (Supabase → JWT Keys). En `npm run dev` la primera visita a cada página siempre tarda.
3. Desde el 15 dic 2026: actualizar Next.js por el parche de seguridad (`npm install next@latest`, build y test).
4. App instalable (PWA) y notificaciones push al barbero cuando le reservan, reprograman o cancelan.
5. WhatsApp Cloud API (validar políticas de Meta; desde 1 ene 2027 la utilidad en Colombia cuesta US$0,002).
6. Antes de cobrar: revisión legal de `/privacidad`, suspensión reforzada en la base, respaldos, Supabase Pro,
   Vercel Pro o Hostinger. Piloto con una barbería real.

## Mensaje para abrir otro chat
> Lee CONTINUAR.md y README.md del zip y sigue con el siguiente paso pendiente.

## Antes de entregar cada cambio
`npm test`, `npm run build`, y si cambió la base: `tests/base_de_datos.sql` en un PostgreSQL vacío.
Los cambios de base van en una migración nueva (004_…); no editar las ya aplicadas.

## Pendiente de Jhonny
¿Porcentaje, arriendo de silla o ambos? · Precios · Barbería piloto · Disponibilidad de barbergo.co y marca en la SIC.
