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
- Hora fija de Colombia (UTC-5) en el MVP. Máximo 2 citas activas por celular. Cancelar o reprogramar en línea hasta que la cita empieza.
- Cobro de suscripción manual (Nequi); 1 mes = 30 días; 3 días de gracia.

## Alojamiento (13 dic 2026)
Aún sin presupuesto para Hostinger: se ensaya en **Vercel Hobby** (solo pruebas, no comercial) con Supabase de pruebas.
Al cobrar: Vercel Pro o Hostinger. Guía en `docs/PASO_A_PASO.md`, secciones E y E2. El código va al repo privado `barbergo`.

## Diseño (pedido explícito de Jhonny)
No le gustó el diseño "suave". Referencia: dashboard oscuro con menú lateral, acento naranja, tarjetas y gráficas; con modo oscuro y claro.
Usar los tokens de `src/app/globals.css` y los componentes de `src/components/` (no colores sueltos).

## Dónde vamos (v0.8, 15 dic 2026)
Código en el repo privado `barbergo` de Jhonny, desplegado en Vercel (barbergo-bay.vercel.app). Usa iPhone.
Su GitHub no está conectado al chat: se le entregan los archivos cambiados en un zip que descomprime sobre su
carpeta, y él hace commit y push. **La lista de pendientes está en `PENDIENTES.md`: mantenerla al día en cada entrega.**

- v0.5: horas según la duración; app instalable y avisos push (VAPID). En computador funcionan; iPhone sin confirmar.
- v0.6: reserva del cliente rediseñada (grabación de beunik.co como referencia), "Mis citas", fotos, Mi barbería.
  "Mis citas" solo muestra lo reservado desde ese celular (cookie con tokens), a propósito.
- v0.7: **migración `004_cobro_automatico.sql` (debe ejecutarla en Supabase)**. Las citas vencidas se cobran solas
  en efectivo (`cobro_auto`); se corrigen desde la cita mientras no estén liquidadas. Se cierran al cargar el panel
  (`src/lib/cierre.js`, una vez por petición) y dentro de `liquidar`; no hay cron. Next.js 16.5.2.

- v0.8: **migración `005_superadmin.sql` (debe ejecutarla en Supabase) y variable `CRON_SECRET` en Vercel**.
  `/super` muestra facturación por barbería (función SQL `facturacion_barberias`, solo superadmin) y "Por cobrar"
  con enlace de WhatsApp; `/super/[id]` edita datos y suscripción, envía aviso, desactiva y elimina (función
  `eliminar_barberia`, solo servidor, exige estar desactivada y escribir el link). Recordatorios: `vercel.json`
  llama cada día a `/api/cron/recordatorios` (13:00 UTC = 8:00 Colombia; en Hobby corre dentro de esa hora);
  avisa por push a los admins cuando faltan 3, 2 o 1 días (una sola vez) y el día del vencimiento, y se registra en
  `recordatorios_suscripcion` para no repetir. Corre solo en producción, nunca por preview.
  El cliente cambia o cancela hasta que la cita empieza (`HORAS_PARA_CANCELAR = 0`, `citaCambiable`).
  Guía de salida a producción: `docs/SALIR_A_PRODUCCION.md`.

- v0.8.1: **migración `006_precio_por_barbero.sql` (Jhonny la ejecuta en el SQL Editor; se puede repetir sin problema)**.
  `equipo_servicios.precio` (null = precio general del servicio). `precioEfectivo()` en `src/lib/reglas.js`; se aplica en la página
  pública, al reservar y en "cliente sin cita". Se edita en Admin → Servicios. Si la 006 no está ejecutada, guardar un servicio
  falla con "No se pudieron asignar los barberos" (y se pierden las asignaciones de ese servicio: hay que volver a marcarlas).
- v0.14.0: **sin migración nueva**. Dinero: `InputPesos` (`components/cliente.js`, también `<Campo type="pesos">`) muestra 100.000 y envía los dígitos en un `<input type="hidden" name=…>`.
  Citas: `Paginador` con números (`numerosDePagina` en `lib/citas.js`) y clases `.pag*`; "Por día" usa `citasPagina` con `orden: 'asc'`; `NavFecha` (flechas/Hoy) en `/barbero`.
  Horas: `pasoDe(duracion)` en `lib/disponibilidad.js` (múltiplos de 30 min arrancan cada 30 min). Antiabuso: `lib/limites.js` (`limitesReserva`, `prefijoIp`), claves `red:<barberia>:<ip>`, `red:<ip>`, `cel:<barberia>:<celular>`; `permitir()` no cambió.
  Splash: estilos en `lib/splash-css.js` (en el `<head>`), barra 4,5 s.
- v0.13.0: **sin migración nueva**. Cierre por inactividad **opcional**: `src/lib/inactividad.js` (`limiteInactividadMs(horas)`; vacío o 0 = nunca) con la variable `INACTIVIDAD_HORAS`; apagado por defecto para no perder avisos push.
  Avisos: `lib/avisos-cliente.js` (`sincronizarDispositivo`), `components/AvisosAuto.js` (corre en `Panel.js` y re-guarda el dispositivo si el permiso ya está dado), `POST /api/avisos` y `pushsubscriptionchange` en `public/sw.js`.
  Arranque: la barra (`#splash .splash-barra i`) dura 3 s (`globals.css`) y `components/Splash.js` quita el splash al terminar la animación. Citas: `.dia`/`.dia-0..6`/`.dia-mal` en `globals.css`, `ListaCitas.js`; `cancelada` ahora es 'mal' en `ui.js`.
  `barbero/page.js`: "Cobrado" = suma de `precio`; "Mi ganancia" = `ganancia(c)` (comisión + propina). Pendiente de decidir: modelo de comisión.
- v0.12.0: **sin migración nueva**. Menú (`components/Menu.js`): el panel lateral y el fondo siempre están en el DOM y se animan con `transition` (nada se desmonta de golpe);
  `destino` guarda el enlace tocado (se marca activo al instante y enciende `.barra-nav` bajo el encabezado hasta que cambia `usePathname`, con tope de 15 s).
  Cargas: `components/Cargando.js` → `Cargando` (esqueleto con `.esqueleto`, para `admin|barbero|super|cuenta`) y `CargandoPantalla` (logo con `.latido`, para raíz, `/b/[slug]` y `/cita/[token]`).
  `main > *` entra con la animación `entrada` (CSS en `globals.css`; respeta `prefers-reduced-motion`). `Splash.js`: 2,6 s la primera vez por sesión (`sessionStorage`), 0,7 s después.
  Login: textos nuevos en `login/page.js`.
- v0.11.0: **sin migración nueva**. Sesión: `src/lib/inactividad.js` (límite 1 h, cookie `bg_actividad` httpOnly que escribe `proxy.js` cada 30 s como máximo;
  si pasó la hora, `proxy.js` hace `signOut({scope:'local'})`, borra cookies y redirige a `/login?error=…`). `login/acciones.js`: `entrar` estrena la marca, `salir` la borra,
  `salirPorInactividad` la llama `components/Inactividad.js` (en `Panel.js`; reloj de 1 h en el navegador y aviso a `/api/actividad` cada 5 min de uso).
  Arranque: `#splash` en `app/layout.js` (CSS al final de `globals.css`, solo con `display-mode: standalone`) + `components/Splash.js`; imágenes de iPhone en
  `public/arranque` (`scripts/crear-arranque.js`, lista de pantallas en `src/lib/arranque.js`). Login móvil: `components/Ilustracion.js` (`Maquina`).
  `enviarRecordatorio` acepta `origen=lista` para volver a `/super`. El proxy no puede distinguir las precargas de enlaces (Next oculta esos encabezados): cuentan como actividad.
- v0.10.0: **migración `008_suspension_y_barberos.sql` (Jhonny la ejecuta en el SQL Editor; repetible)**.
  `barberia_operativa(b)` (vence_el + días de gracia, hora de Colombia; el superadmin siempre pasa) + políticas RESTRICTIVAS de insert/update/delete
  en las tablas de la barbería + `marcar_cita`, `liquidar` y `anular_liquidacion` la revisan. Lectura no se bloquea. `exigirBarbero({ escribir: true })`
  pregunta `barberia_operativa` por RPC (el barbero no puede leer la suscripción). `eliminar_barbero(id, barberia)` (solo service_role) borra solo sin historial.
  Admin → Citas: vistas `dia` | `barbero` | `todas` (`VISTAS` en `src/lib/citas.js`); `FiltrosCitas.js` (cliente) navega solo al cambiar fecha o barbero.
  Admin → Barberos: `editarBarbero` (correo con `auth.admin.updateUserById`; si la persona está en más de un equipo solo cambia el nombre público) y `eliminarBarbero`.
  Superadmin: `contarBarberos` en `src/lib/reglas.js`.
- v0.9.0: **migración `007_indices.sql` (Jhonny la ejecuta en el SQL Editor; repetible)**. Login con `Marca` (logo `/icono-192.png` + BarberGo).
  Admin → Citas: `VistaCitas.js` (presentación) + `page.js` (consultas). Dos vistas: "Por día" (con filtro por barbero) y "Todas las citas"
  (filtros barbero/estado/desde/hasta, 20 o 50 por página, `citasPagina` con `count: exact` y `range`). Filtros y direcciones en
  `leerFiltros`/`urlCitas` (`src/lib/citas.js`, con pruebas). Las acciones de cobrar y pasar vuelven a la misma lista: `ruta` validada por regex.
  `todasLasFilas` (`src/lib/consultas.js`) evita el tope silencioso de 1000 filas de Supabase en el panel y en liquidaciones.
  `exigirAdmin` pide la suscripción una vez por petición; `cerrarVencidas` corre como máximo una vez por minuto por barbería (memoria del servidor).
  Fotos: se comprimen en el navegador (640 px, JPG, ≤150 KB si se puede) y se guardan con caché de un año.
  Todas las consultas filtran por `barberia_id` además de la seguridad por filas (revisado en v0.9).
  **Cómo entregar cambios a Jhonny:** zip con una carpeta `cambios_vX/`; él corre `cp -r cambios_vX/. .` en la raíz del repo
  y revisa `git status` (no debe haber líneas `deleted:`). Una vez un commit borró `package.json` por copiar mal.
  **Regla:** no agregar funciones que no pidió; proponerlas primero.

## Diseño del cliente
Pidió que sea mucho mejor que beunik. Mantener: un solo recorrido, pocos toques, fotos grandes, tiquete de turno,
franja de barbería, títulos con `.titular`.

## Siguiente paso (orden en PENDIENTES.md)
Ver `PENDIENTES.md` (lista en orden). Primero corregir lo que Jhonny reporte al probar.

## Qué pasarle a otro chat
Lo mejor: el zip completo del proyecto (sin `node_modules`, `.next` ni `.env.local`) y el mensaje de abajo.
Si el chat no admite zip, lo mínimo: `README.md`, `CONTINUAR.md`, `PENDIENTES.md`, `CLAUDE.md`, `package.json`,
`supabase/migrations/*.sql` y solo los archivos de `src/` de lo que se vaya a tocar. Nunca pegar claves.

Plan de WhatsApp: `docs/WHATSAPP.md`.

## Mensaje para abrir otro chat
> Lee CONTINUAR.md y README.md del zip y sigue con el siguiente paso pendiente.

## Antes de entregar cada cambio
`npm test`, `npm run build`, y si cambió la base: `tests/base_de_datos.sql` en un PostgreSQL vacío.
Los cambios de base van en una migración nueva (007_…); no editar las ya aplicadas.

## Pendiente de Jhonny
¿Porcentaje, arriendo de silla o ambos? · Precios · Barbería piloto · Disponibilidad de barbergo.co y marca en la SIC.
