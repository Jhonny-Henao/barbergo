# BarberGo · Lista de pendientes
Última actualización: 17 dic 2026 (v0.14.0). Leyenda: ✅ hecho y verificado · 🟡 construido, falta probarlo con Supabase real o en celular · ⬜ falta.
Decisión de Jhonny (15 dic): **WhatsApp oficial va al final**, después del piloto.

## Construido
- ✅ Base de datos con seguridad por barbería, liquidaciones, límite de intentos, cobro automático, superadmin (migraciones 001 a 005, probadas en PostgreSQL)
- ✅ Login por rol, despliegue en Vercel con Supabase, fotos en Supabase, cobro automático, avisos al barbero (probados por Jhonny)
- 🟡 Reserva del cliente (barbero con foto, servicio, día, hora), "Mis citas", "Lo de siempre", calendario, cómo llegar; cambiar o cancelar hasta que empieza
- 🟡 Admin: resumen, citas (reprogramar, pasar a otro barbero, corregir cobro), clientes, servicios, horarios, equipo, gastos, liquidaciones, reporte CSV, Mi barbería
- 🟡 Superadmin: facturación por barbería, "Por cobrar" con WhatsApp, editar datos y suscripción, desactivar y eliminar
- 🟡 Recordatorio de vencimiento (cron diario + aviso al celular)
- 🟡 Precio distinto por barbero (migración 006)
- 🟡 Cambio de contraseñas (superadmin a admin, admin a sus barberos, cada uno la suya)
- 🟡 Login con la frase "Tu barbería. Tu negocio. Todo bajo control." y "Accede al panel de administración de tu barbería." (v0.12)
- 🟡 Arranque: los estilos del splash van dentro del HTML (se pinta apenas llega la primera respuesta, ≈0,4 s en pruebas) y la barra se llena en 4,5 s (≈5,2 s la primera vez por sesión; ≈1,4 s en recargas). Se cambia en `DURACION_BARRA`, `src/lib/splash-css.js` (v0.14)
- 🟡 Todos los campos de dinero muestran puntos de miles mientras se escribe (100.000) y envían el número limpio (v0.14)
- 🟡 Citas: el día ya no se monta en pantallas anchas; "Por día" también se pagina (20 o 50) y el paginador tiene números de página y un tono neutro suave (v0.14)
- 🟡 Mi agenda: fecha con flechas, calendario y "Hoy", que filtra sola sin botón "Ver" (v0.14)
- 🟡 Reserva del cliente: los servicios de 60 min también se ofrecen a y media (10:30, 12:30) si el barbero tiene el espacio (v0.14)
- 🟡 Protección de reservas rediseñada: límites por barbería y por red compartida más amplios (30 reservas por hora por red y barbería, 60 con Turnstile), tope global solo contra robots (300 por hora), 10 intentos por día por celular y barbería; direcciones IPv6 agrupadas por /64 (v0.14)
- ⬜ Rendimiento (revisar con datos reales): consultas livianas y paginadas ✅ (v0.9–v0.14), índices ✅ (migración 007), fotos comprimidas ✅ (v0.9); conexiones: la app habla con Supabase por HTTPS (PostgREST), no abre conexiones directas a PostgreSQL, así que el pool lo administra Supabase; si algún día se usa una conexión directa, usar el pooler (puerto 6543)
- 🟡 Menú del celular que se desliza al abrir y cerrar, con fondo que se desvanece; enlace tocado queda marcado al instante; barra fina bajo el encabezado mientras llega la pantalla (v0.12)
- 🟡 Cargas del panel como esqueleto con la misma forma de la pantalla (sin saltos) y entrada suave del contenido al cambiar de vista; páginas sin menú cargan con el logo latiendo (v0.12)
- 🟡 Pantalla de arranque animada al abrir la app instalada (logo + barra) e imágenes de arranque para 12 tamaños de iPhone, en vez de la pantalla negra (v0.11)
- 🟡 Login en celular sin hueco negro: portada con una máquina de cortar dibujada en SVG (v0.11)
- 🟡 Superadmin → "Por cobrar": botón "Enviar aviso" (notificación al celular del admin) junto al de WhatsApp (v0.11)
- 🟡 Cierre de sesión por inactividad: **apagado por defecto** (así no se pierden los avisos). Se enciende con `INACTIVIDAD_HORAS` en Vercel (ej. 12) (v0.13)
- 🟡 Avisos siempre activos: al entrar a la app el celular se vuelve a registrar solo si ya diste el permiso; no hay que tocar "Activar avisos" en cada inicio de sesión (v0.13)
- 🟡 Citas: el día de la semana sale con un color por día; canceladas y "no asistió" salen en rojo (v0.13)
- 🟡 Mi agenda: "Cobrado" (valor completo del servicio) separado de "Mi ganancia" (comisión y propinas) (v0.13)
- 🟡 Citas del admin con tres vistas: Por día (todo el equipo), Por barbero (con fecha opcional) y Todas las citas; los filtros de día y barbero se aplican solos al elegir (v0.10)
- 🟡 Admin → Barberos: editar nombre, celular y correo; eliminar barberos sin historial (con historial se desactivan) (v0.10)
- 🟡 Superadmin: columna "Barberos" por barbería (activos de total) y total en la plataforma (v0.10)
- 🟡 Suspensión reforzada en la base de datos (migración 008): una barbería suspendida no puede escribir nada, ni por la API; el barbero también queda bloqueado en la app (v0.10)
- 🟡 Login con logo y marca en celular (v0.9)
- 🟡 Citas del admin: filtro por barbero, estado y fechas; vista "Todas las citas" con 20 o 50 por página (v0.9)
- 🟡 Consultas más livianas: el panel y las liquidaciones ya no se cortan en 1000 filas; menos consultas repetidas; cobro automático como máximo una vez por minuto por barbería (v0.9)
- 🟡 Índices en la base (migración 007) y fotos comprimidas a unos 150 KB antes de subirlas (v0.9)
- ✅ Next.js 16.5.2

## Camino a las pruebas gratis con varias barberías (en este orden)
1. ⬜ **Ejecutar las migraciones 006, 007 y 008** en el SQL Editor y volver a marcar los barberos de los servicios (docs/PASO_A_PASO.md, secciones N, O y P)
2. ⬜ **Probar tú todo el recorrido** en tu Supabase actual y anotar fallas: crear barbería → admin → barbero con foto → servicio → horario → reservar como cliente → cambiar y cancelar → cobrar → liquidar → recordatorio (Cron Jobs → Run) → eliminar barbería de ensayo
3. ⬜ Corregir lo que salga del punto 2 (aquí está la mayor parte del trabajo que queda)
4. ⬜ Recuperar contraseña por correo ("olvidé mi contraseña"): hoy solo la restablece el superadmin al admin y el admin al barbero; si tú olvidas la tuya hay que cambiarla desde Supabase. Requiere correo propio (SMTP, por ejemplo Resend) porque el correo gratis de Supabase es muy limitado
5. ⬜ Proyecto `barbergo-prod` aparte en Supabase con las migraciones 001 a 006 y tu superadmin nuevo; variables de Vercel apuntando a ese
6. ⬜ Respaldos: el plan gratis de Supabase no los tiene y se pausa tras una semana sin uso. Con clientes reales, Pro (US$25/mes) o respaldo manual cada semana
7. ⬜ Antibot Turnstile activado (docs/PASO_A_PASO.md, sección H) y `CRON_SECRET` puesto
8. ✅ Suspensión reforzada en la base (migración 008, falta probar con Supabase real: deja vencer una barbería de ensayo y prueba marcar una cita como barbero)
9. ⬜ Guía corta de uso para las barberías (una página con capturas) y un WhatsApp tuyo para reportes de fallas
10. ⬜ Elegir 2 o 3 barberías piloto y acompañarlas la primera semana

## Antes de cobrar
- ⬜ Vercel Pro (US$20/mes) o Hostinger. Vercel gratis es solo uso personal no comercial; con negocios ajenos es zona gris
- ⬜ Supabase Pro con respaldos
- ⬜ Revisión legal de `/privacidad` y términos del servicio (datos personales, Ley 1581 de 2012)
- ⬜ Dominio barbergo.co (cerca de US$30 al año) y consulta de la marca en la SIC
- ⬜ Definir planes y precios ($29.900 / $59.900 / $99.900 son propuestas) y cómo se cobra (hoy: Nequi a mano)
- ⬜ Guía completa en `docs/SALIR_A_PRODUCCION.md`

## Después del piloto (según lo que pidan las barberías)
- ⬜ WhatsApp oficial (Cloud API de Meta): confirmación y recordatorio al cliente con botón "Confirmo asistencia", aviso al barbero. Plan en `docs/WHATSAPP.md`. Antes hay que crear la línea, la cuenta de Meta y verificar el negocio (puede tardar)
- ⬜ Cuenta del cliente para ver sus citas en cualquier celular (código por WhatsApp o SMS: tiene costo; depende del punto anterior)
- ⬜ Estadísticas más completas (horas pico, clientes que no vuelven, comparativo entre meses)
- ⬜ Plan por barbería con límites (cantidad de barberos, funciones)
- ⬜ Zona horaria por barbería (hoy todo es hora de Colombia)

## Decisiones tuyas pendientes
- ¿Porcentaje por barbero, arriendo de silla o ambos? (hoy: porcentaje)
- ¿Planes de $29.900, $59.900 y $99.900?
- ¿Qué barberías harán el piloto?
