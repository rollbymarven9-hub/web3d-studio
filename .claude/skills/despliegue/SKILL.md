---
name: despliegue
description: Publicar un sitio del estudio - comprobaciones previas, export estático a Vercel, Netlify, Cloudflare Pages o un servidor propio con nginx, cabeceras de seguridad, dominio, verificación posterior, vuelta atrás y monitorización. Solo se ejecuta cuando el usuario lo pide.
disable-model-invocation: true
argument-hint: "<app> <destino>"
---

# Despliegue

**Estado**: no se ha desplegado nada desde este proyecto. El usuario pidió expresamente no
publicar la demo. Los pasos de cada destino siguen la documentación de cada proveedor y **no
están verificados aquí**; la primera vez se comprueban uno a uno y se anota el resultado en
`docs/errores-conocidos.md`.

## Puerta de autorización

Desplegar es público y puede costar dinero. Antes de cualquier comando que publique:

1. Decir qué se va a publicar, dónde, con qué dominio y qué coste puede tener.
2. Esperar un sí explícito del usuario para **ese** despliegue.
3. Las credenciales del proveedor las configura el usuario en el entorno; nunca se piden en el chat.

Una autorización anterior no vale para un despliegue nuevo.

## Antes de publicar

- [ ] Puerta de calidad en verde sobre el commit exacto (`control-calidad`), con Lighthouse.
- [ ] `NEXT_PUBLIC_SITE_URL` con el dominio definitivo en el entorno de compilación.
- [ ] Contenido revisado: sin textos de relleno ni datos ficticios que no deban salir.
- [ ] Licencias de fuentes, imágenes, modelos y bibliotecas comprobadas (GSAP incluida).
- [ ] Rama limpia y commit etiquetado.

## Qué se publica

`npm run build` deja el sitio completo en `out/` y las cabeceras en `out/_headers`. Es estático:
cualquier servidor de archivos sirve.

| Destino | Cómo | Cabeceras |
|---|---|---|
| Netlify / Cloudflare Pages | Carpeta de publicación `out`, comando `npm run build` | Leen `out/_headers` |
| Vercel | Proyecto Next.js con export estático | `node scripts/security-headers.mjs --format=json` y trasladarlas a `vercel.json`; los hashes cambian en cada build, así que el paso debe ir en el build |
| Servidor propio (VPS con nginx) | Copiar `out/` al directorio del sitio | `node scripts/security-headers.mjs --format=nginx` e incluir el resultado en el bloque `server` |

Para nginx, además: `try_files $uri $uri/ /404.html`, compresión Brotli o gzip, caché
`public, max-age=31536000, immutable` para `/_next/static/` y `max-age=0, must-revalidate` para
el HTML, HTTPS con renovación automática y `Strict-Transport-Security`.

## Después de publicar

1. Abrir el sitio en móvil y escritorio reales; recorrer el hero entero.
2. Comprobar las cabeceras de la URL pública (`curl -sI https://dominio/`): CSP presente y sin
   errores de CSP en la consola del navegador.
3. Lighthouse contra la URL pública, ahora sí con red y dispositivo reales.
4. `robots.txt`, `sitemap.xml` y la imagen Open Graph responden con el dominio correcto.
5. Anotar URL, commit, fecha y resultados en el informe de entrega.

## Vuelta atrás

Antes de publicar, saber cómo se vuelve a la versión anterior en ese alojamiento (despliegue
previo en Vercel, Netlify o Cloudflare; copia de la carpeta anterior en un VPS). Si algo falla:
primero restaurar, luego investigar.

## Monitorización

Mínimo: comprobación de disponibilidad externa y aviso de caducidad del certificado. Recomendado:
recogida de Core Web Vitals reales con la biblioteca `web-vitals` hacia un endpoint propio, y
errores de JavaScript. Cada servicio añadido amplía `connect-src` y necesita aviso de privacidad.
Nada de esto está configurado.
