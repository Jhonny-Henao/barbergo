# Salir a producción: qué se necesita y cuánto cuesta
Cifras del 15 de diciembre de 2026, con el dólar cerca de $3.500. Verifícalas antes de pagar: los precios cambian.

## 1. Dónde vive cada cosa
| Pieza | Para qué | Ensayo (hoy) | Vender |
|---|---|---|---|
| Vercel | La aplicación | Hobby, gratis, **solo uso no comercial** | Pro, US$20 al mes |
| Supabase | Base de datos, login y fotos | Free: 500 MB, sin respaldos, se pausa tras una semana sin uso | Pro, desde US$25 al mes, con respaldo diario |
| Dominio `.co` | barbergo.co | No hace falta | Cerca de US$30 al año (varía por registrador; algunos lo regalan el primer año y cobran más al renovar) |

**Total para vender:** unos US$45 al mes (cerca de $159.000 COP) más el dominio. Un solo pago sirve para todas las barberías
mientras no se superen los límites de uso. Con 3 barberías a $59.900 ya lo cubres.

Alternativa más barata a Vercel Pro: Hostinger (Node.js administrado), con la misma base en Supabase. Cambia el despliegue, no el código.

## 2. Pasos antes de entregarle la app a una barbería
1. Probar todo el recorrido con tu Supabase de pruebas (`PENDIENTES.md`, punto 2).
2. Crear un proyecto **nuevo** en Supabase llamado `barbergo-prod`, plan Pro, y ejecutar ahí las migraciones 001 a 005 en orden.
   Datos de pruebas y datos reales nunca en el mismo proyecto.
3. En `barbergo-prod`: Authentication → desactivar "Allow new users to sign up", poner tu dirección como Site URL.
4. Crear tu usuario superadmin en producción (`npm run crear-superadmin`, con las claves de producción en `.env.local`).
5. Pasar Vercel a Pro, o publicar en Hostinger. Variables de entorno de producción con las claves de `barbergo-prod`, `CRON_SECRET` y las de avisos.
6. Comprar el dominio y conectarlo (Vercel → Settings → Domains).
7. Activar el antibot Turnstile (sección H de `PASO_A_PASO.md`).
8. Que un abogado revise `/privacidad` y redacte los términos del servicio. Es obligatorio (Ley 1581 de 2012, datos personales de clientes).
9. Consultar la marca en la SIC. Ya existe una app llamada "Barbergo" de otra empresa.
10. Piloto con una barbería: acompañarla la primera semana, corregir lo que falle y recién después cobrar.

## 3. Cómo se vende y se cobra hoy
- Tú creas la barbería desde `/super`, con su admin y el vencimiento.
- La barbería te paga por Nequi, tú registras el pago y el vencimiento se corre 30 días por mes pagado.
- Si no paga: 3 días antes y el día del vencimiento le llega aviso; pasado el vencimiento tiene 3 días de gracia y luego el panel queda
  en solo lectura y los clientes ya no pueden reservar. Al registrar el pago todo vuelve a funcionar.

## 4. Costos que aparecen más adelante
- WhatsApp oficial para avisos automáticos: pago por mensaje (en Colombia, utilidad US$0,0008 y desde el 1 de enero de 2027 US$0,002).
- Más almacenamiento o tráfico si crecen las fotos y las citas: se ve en los paneles de Vercel y Supabase.
