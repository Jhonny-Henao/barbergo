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

## Diseño (pedido explícito de Jhonny)
No le gustó el diseño "suave". Referencia: dashboard oscuro con menú lateral, acento naranja, tarjetas y gráficas; con modo oscuro y claro.
Usar los tokens de `src/app/globals.css` y los componentes de `src/components/` (no colores sueltos).

## Dónde vamos (v0.2)
Ver tabla del README. Jhonny ya conectó Supabase (`.env.local`), entró y creó una barbería con la v1.
Falta que aplique `002_dinero.sql` y pruebe lo nuevo.

## Siguiente paso, en orden
1. Corregir lo que Jhonny reporte al probar (PASO_A_PASO, sección D) más: liquidaciones, gastos, clientes y cambio de contraseña.
   Revisar sobre todo las consultas con relaciones anidadas.
2. Actualizar Next.js: parche de seguridad anunciado para el 15 dic 2026 (`npm install next@latest`, build y test).
3. Restablecer contraseñas desde la app (superadmin → admins; admin → sus barberos).
4. Antes de publicar: Turnstile + límite por IP, política de privacidad, suspensión reforzada en la base, copias (Supabase Pro).
5. Avisos: PWA y push; después WhatsApp Cloud API (validar políticas de Meta; desde 1 ene 2027 la utilidad en Colombia cuesta US$0,002).
6. Publicar en Hostinger y piloto con una barbería real.

## Antes de entregar cada cambio
`npm test`, `npm run build`, y si cambió la base: `tests/base_de_datos.sql` en un PostgreSQL vacío.
Los cambios de base van en una migración nueva (003_…); no editar 001 ni 002.

## Pendiente de Jhonny
¿Porcentaje, arriendo de silla o ambos? · Precios · Barbería piloto · Disponibilidad de barbergo.co y marca en la SIC.
