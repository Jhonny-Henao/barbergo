# BarberGo · Paso a paso

## Si ya tenías la versión 1 funcionando (hazlo así)
1. Detén `npm run dev` (Ctrl + C) y renombra tu carpeta a `barbergo_v1` (queda como respaldo).
2. Descomprime el nuevo `barbergo.zip`.
3. Copia tu `.env.local` de `barbergo_v1` a la carpeta nueva (si habías hecho `git init`, copia también `.git`).
4. Supabase → **SQL Editor** → pega TODO `supabase/migrations/002_dinero.sql` → **Run** (una sola vez).
   No vuelvas a ejecutar el 001.
5. `npm install` y `npm run dev`.

> Sin `.env.local` (URL, publishable key y secret key) la app no conecta. Ese archivo nunca se sube ni se comparte.

## Nombres
BarberGo es **un solo proyecto**: el front (pantallas) y el back (acciones y reglas) viven juntos en Next.js.
No se crean dos proyectos.

| Cosa | Nombre |
|---|---|
| Carpeta y repositorio de GitHub (privado) | `barbergo` |
| Supabase para pruebas | `barbergo-dev` |
| Supabase para clientes reales | `barbergo-prod` |
| Ramas | `dev` (trabajo) y `main` (lo publicado) |

Dentro del proyecto:
- **Front:** `src/app/**/page.js`, `src/components/`
- **Back:** `src/app/**/acciones.js`, `src/lib/`, `supabase/migrations/`

## A. Preparar el computador (una sola vez)
1. Instala **Node.js 24 LTS** (nodejs.org), **Git** (git-scm.com) y **Visual Studio Code**.
2. En una terminal comprueba: `node -v` y `git --version`.
3. Descomprime `barbergo.zip` y abre la carpeta `barbergo` en VS Code.

## B. Crear la base de datos (Supabase)
1. En supabase.com crea el proyecto `barbergo-dev` (región East US). Guarda la contraseña de la base.
2. **SQL Editor** → ejecuta, en orden y una sola vez cada uno: `001_esquema.sql`, `002_dinero.sql` y `003_seguridad.sql` (carpeta `supabase/migrations`).
3. **Authentication**: desactiva el registro público de usuarios (*Allow new users to sign up*).
4. **Project Settings → API Keys / Data API**: copia la URL, la *publishable key* y la *secret key*.

## C. Correr en tu computador
1. `npm install`
2. Copia `.env.example` como `.env.local` y pega los tres valores.
3. Agrega temporalmente a `.env.local`:
   ```
   SUPER_CORREO=tucorreo@ejemplo.com
   SUPER_CLAVE=una-clave-larga-de-12-o-mas
   SUPER_NOMBRE=Jhonny
   ```
4. `npm run crear-superadmin` y luego **borra esas tres líneas**.
5. `npm run dev` → abre http://localhost:3000/login

## D. Primera prueba (en este orden)
1. Entra como superadmin → crea la barbería `el-corte` con su admin.
2. Sal y entra como admin → **Barberos**: crea uno.
3. **Servicios**: crea "Corte" y marca quién lo hace.
4. **Horarios**: guarda el horario de cada barbero.
5. En una ventana privada abre `http://localhost:3000/b/el-corte` y reserva.
6. Entra como barbero → mira la cita → márcala **Cobrada** → revisa lo ganado.
7. Crea una SEGUNDA barbería y confirma que su admin no ve nada de la primera.
8. Prueba cancelar desde el link de la cita.

Si algo falla, copia el error completo de la terminal y pégalo en el chat junto con `CONTINUAR.md`.

## E. Subir a GitHub
Crea en github.com un repositorio **privado** llamado `barbergo`, **vacío** (sin README). En la terminal, dentro de la carpeta:
```
git init -b main
git add .
git check-ignore .env.local     # debe responder: .env.local
git commit -m "BarberGo v0.2"
git remote add origin https://github.com/TU-USUARIO/barbergo.git
git push -u origin main
```
Si git pide identificarte: `git config --global user.name "Tu nombre"` y `git config --global user.email "tu@correo"`, y repite el commit.

Cada cambio posterior: `git add .` → `git commit -m "qué cambiaste"` → `git push`.

## E2. Ensayos en Vercel (gratis, solo pruebas)
El plan Hobby de Vercel es para uso personal **no comercial**: sirve para probar, no para cobrar a barberías.
1. vercel.com → entra con GitHub → **Add New → Project** → importa `barbergo`.
2. Framework: Next.js (lo detecta solo). No cambies los comandos.
3. **Environment Variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
   (los mismos de tu `.env.local`, apuntando al Supabase de pruebas).
4. **Deploy**. Desde ahí, cada `git push` a `main` publica solo. Si cambias una variable, haz **Redeploy**.
5. Usa solo datos de prueba: todavía no hay protección contra reservas falsas.

## F. Publicar en Hostinger (cuando la prueba D salga bien)
1. Crea `barbergo-prod` en Supabase y repite B. Crea tu superadmin apuntando a producción.
2. En hPanel: **Websites → Add website → Node.js web app** (requiere plan Business o Cloud).
3. Conecta el repositorio `barbergo`, rama `main`. Framework Next.js, Node 24, build `npm run build`, start `npm start`.
4. Variables de entorno: las tres de `.env.example` con los valores de **prod**. Si cambias una `NEXT_PUBLIC_`, vuelve a compilar.
5. Conecta el dominio y activa SSL.

Los nombres de los menús pueden variar un poco en cada servicio.

## G. Claves y archivos .env
- `.env.local`: tus claves reales. Git lo ignora: **no tienes que borrarlo ni ocultarlo** antes de subir.
- `.env.example`: plantilla con valores falsos. Sí se sube. No pongas claves ahí.
- En Vercel las claves se escriben en **Settings → Environment Variables**.
- Si una clave secreta llegó a GitHub: en Supabase → API Keys crea una nueva secret key, ponla en `.env.local` y en Vercel,
  y **elimina la anterior**. Borrar el archivo en un commit posterior no basta, porque queda en el historial.

## H. Antibot (opcional, recomendado al abrir al público)
En Cloudflare → Turnstile crea un widget para tu dominio y pon `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`
en `.env.local` y en Vercel. Sin ellas solo actúa el límite de intentos.

## I. Avisos al barbero (gratis)
1. En la carpeta del proyecto, **una sola vez**: `npx web-push generate-vapid-keys`
2. Agrega a `.env.local` y a Vercel (Settings → Environment Variables):
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = la Public Key
   - `VAPID_PRIVATE_KEY` = la Private Key (secreta)
   - `VAPID_SUBJECT` = `mailto:` seguido de tu correo
3. En Vercel haz **Redeploy**.
4. El barbero entra a **Mi agenda** → **Activar avisos** → **Probar**, en cada celular donde quiera recibirlos.
   - Android: con Chrome. Puede instalar la app desde el menú → "Agregar a pantalla principal".
   - iPhone (iOS 16.4 o superior): primero Compartir → **Agregar a inicio**, abrir desde ese ícono y ahí activar.
5. Si cambias las llaves, todos deben volver a activar los avisos.

## J. Migración 004 y cobro automático
En Supabase → SQL Editor, ejecuta **una vez** `supabase/migrations/004_cobro_automatico.sql`, **antes** de subir el código.
Sin esa migración la app sigue funcionando, pero las citas no se cobran solas (queda un aviso en los registros de Vercel).

## K. Avisos en iPhone
Safari → tu página → Compartir → **Agregar a inicio** → abrir BarberGo desde el ícono nuevo → iniciar sesión →
Mi agenda → **Activar avisos** → Permitir → Probar. Necesita iOS 16.4 o superior. Brave y Chrome en iPhone no sirven para el primer paso.

## L. Migración 005 y recordatorios de vencimiento
1. En Supabase → SQL Editor, ejecuta **una vez** `supabase/migrations/005_superadmin.sql`, **antes** de subir el código.
2. Inventa una clave larga con solo letras y números (mínimo 16). En Vercel → Settings → Environment Variables agrega
   `CRON_SECRET` con esa clave, en **Production**. Opcional: `NEXT_PUBLIC_DATOS_PAGO` (ej: `Nequi 300 123 4567`) para
   que salga en el mensaje de cobro.
3. Sube el código (`git push`) o haz **Redeploy**. El archivo `vercel.json` registra el recordatorio diario.
4. Comprueba que existe: Vercel → tu proyecto → Observability → Schedules → Cron Jobs. Debe aparecer `/api/cron/recordatorios`.
5. Para probarlo sin esperar, en Cron Jobs toca **Run** (o abre el enlace desde Vercel). La respuesta lista las barberías avisadas.
   Los cron solo corren en la versión de **producción**, no en las de vista previa.

Cómo funciona: cada mañana se revisa cuánto falta para cada vencimiento. Si faltan 3, 2 o 1 días (una sola vez) o vence hoy,
le llega un aviso al celular de los admins de esa barbería y a ti un resumen. Los admins que no tienen avisos activados salen
marcados "sin avisos, escríbele": para ellos usa el botón **Cobrar por WhatsApp** de tu panel. El plan gratis de Vercel solo
permite un cron al día y lo ejecuta en cualquier minuto de esa hora (entre las 8:00 y las 8:59 de Colombia).


## M. Cómo actualizar sin perder archivos
Los cambios llegan en un zip con una carpeta `cambios_vX/`. Descomprímela dentro de tu carpeta del proyecto y, en Git Bash,
dentro del proyecto: `cp -r cambios_vX/. .` y luego `rm -r cambios_vX`. Antes de `git add .`, corre `git status`:
no debe salir ninguna línea `deleted:`. Si sale, no hagas commit y avísame.

## N. Migración 006 y precio por barbero
1. En Supabase → SQL Editor, pega y ejecuta el contenido de `supabase/migrations/006_precio_por_barbero.sql` (una línea de SQL; repetirla no daña nada).
   Hazlo **antes** de usar Servicios con el código nuevo.
2. Admin → Servicios: junto a cada barbero escribe su precio si cobra distinto; vacío = precio general.
3. Si guardaste un servicio antes de ejecutar la 006, abre ese servicio y vuelve a marcar sus barberos.

## O. Migración 007 (índices)
1. En Supabase → SQL Editor, pega y ejecuta el contenido de `supabase/migrations/007_indices.sql`. Solo crea índices (no toca datos) y se puede repetir.
2. No hace falta hacer nada más: la base los usa sola.

Qué cambia para ti: en Admin → Citas hay dos pestañas, **Por día** (con filtro por barbero) y **Todas las citas** (filtros por barbero, estado y fechas,
con 20 o 50 por página). El login ahora muestra el logo y BarberGo arriba en el celular.

## P. Migración 008 (suspensión reforzada y eliminar barberos)
1. En Supabase → SQL Editor, pega y ejecuta `supabase/migrations/008_suspension_y_barberos.sql`. Se puede repetir.
2. Desde ese momento, una barbería suspendida (suscripción vencida y sin días de gracia, o desactivada) no puede cambiar nada, ni siquiera llamando a la API directamente. Sigue pudiendo ver sus datos. Al renovar la suscripción vuelve a trabajar sola.
3. Para probar: en `/super`, abre una barbería de ensayo y pon el vencimiento en una fecha pasada, con días de gracia en 0. Entra como su barbero e intenta cobrar una cita: debe decir que la suscripción está suspendida. Vuelve a poner una fecha futura y funciona.

Qué cambia en pantalla:
- **Citas:** pestañas Por día, Por barbero y Todas las citas. En las dos primeras, al elegir la fecha o el barbero se filtra solo.
- **Barberos:** cada uno tiene "Editar datos" (nombre, celular, correo) y "Eliminar". Solo se elimina a quien nunca tuvo citas, pagos ni adelantos; los demás se desactivan y conservan su historial.
- **Superadmin:** la tabla de barberías muestra cuántos barberos activos tiene cada una.

## Q. Arranque de la app, sesión de 1 hora y aviso a barberías por cobrar (v0.11)
No hay migración nueva: solo sube el código.

- **Pantalla de arranque en el iPhone:** el iPhone guarda la imagen de arranque cuando se agrega la app al inicio. Para verla, **borra el ícono de BarberGo del inicio**, abre la página en Safari y vuelve a hacer Compartir → Agregar a inicio. Después, al abrir la app se ve el logo con la barra y no la pantalla negra. Si aun así tarda en cargar, mira la región de Vercel y de Supabase (deben estar cerca).
- **Sesiones:** cualquier persona que pase 1 hora sin usar la app vuelve al ingreso, con el aviso "Cerramos tu sesión por inactividad". Solo se cierra ese dispositivo. Los avisos al celular no cuentan como actividad.
- **Por cobrar:** en la lista del superadmin, cada barbería tiene **Enviar aviso** (llega al celular del admin si activó los avisos) y **Cobrar por WhatsApp**.

## R. Retoques de pantalla (v0.12)
No hay migración nueva: solo sube el código.
- **Arranque:** al abrir la app dura unos 2 o 3 segundos, con barra que se llena. Las recargas siguientes en la misma sesión son más cortas. Si quieres otra duración, cambia `PRIMERA_VEZ_MS` en `src/components/Splash.js`.
- **Menú del celular:** se desliza al abrir y al cerrar, y el enlace que tocas queda marcado enseguida.
- **Cargas:** al cambiar de vista aparece un esqueleto con la forma de la pantalla y luego el contenido entra suave.

## S. Ajustes v0.13 (sesión, avisos, citas)
- **Sesión:** ya no se cierra por inactividad. Si algún día la quieres, en Vercel → Settings → Environment Variables agrega `INACTIVIDAD_HORAS` (ej. `12`) y haz un push; vacío o `0` la deja apagada.
- **Avisos:** el permiso se da una sola vez por celular (en iPhone, desde el ícono instalado, iOS 16.4+). Después la app se vuelve a registrar sola en cada entrada. Si el celular cambia el registro, también se corrige solo.
- **Cobrado y ganancia:** "Cobrado" es el precio completo del corte; "Mi ganancia" es la comisión del barbero más propinas. Si el barbero se queda con todo, pon su comisión en 100 en Admin → Barberos.
- **Citas:** el día sale con un color por día; canceladas y "no asistió" en rojo.

## T. Ajustes v0.14 (dinero, citas, reservas)
- **Dinero:** al escribir 100000 se ve 100.000. El servidor recibe el número limpio, no hay que cambiar nada más.
- **"Demasiados intentos" al reservar:** la regla anterior contaba 10 reservas por hora por red (IP) para todas las barberías juntas, y un Wi-Fi compartido (tu casa, una oficina, una universidad) es una sola IP. Ahora se cuenta por barbería, con 30 por hora por red (60 si el robot ya se verificó con Turnstile), un tope global de 300 por hora solo contra robots y 10 intentos por día por celular y barbería. Cambiar el nombre o el celular no desbloquea a quien abusa de la red, pero una red compartida ya no se bloquea sola. Se puede ajustar en `src/lib/limites.js`.
- **Turnstile:** activarlo (sección de claves de Cloudflare) es lo que permite dejar el tope de red alto sin abrir la puerta a robots.
- **Horas de 60 min:** se ofrecen cada 30 min (10:00, 10:30, 11:00…) siempre que quepa la hora completa sin chocar con otra cita.

