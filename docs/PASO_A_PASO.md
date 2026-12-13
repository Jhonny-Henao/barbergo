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
2. **SQL Editor** → ejecuta, en orden y una sola vez cada uno: `001_esquema.sql` y `002_dinero.sql` (carpeta `supabase/migrations`).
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
Crea en github.com un repositorio **privado** llamado `barbergo` (vacío) y en la carpeta:
```
git init -b main
git add .
git status        # confirma que NO aparece .env.local
git commit -m "Base de BarberGo"
git remote add origin https://github.com/TU-USUARIO/barbergo.git
git push -u origin main
git checkout -b dev
```

## F. Publicar en Hostinger (cuando la prueba D salga bien)
1. Crea `barbergo-prod` en Supabase y repite B. Crea tu superadmin apuntando a producción.
2. En hPanel: **Websites → Add website → Node.js web app** (requiere plan Business o Cloud).
3. Conecta el repositorio `barbergo`, rama `main`. Framework Next.js, Node 24, build `npm run build`, start `npm start`.
4. Variables de entorno: las tres de `.env.example` con los valores de **prod**. Si cambias una `NEXT_PUBLIC_`, vuelve a compilar.
5. Conecta el dominio y activa SSL.

Los nombres de los menús pueden variar un poco en cada servicio.
