---
name: hero-cinematografico
description: Hero «3D» por secuencia de fotogramas - un vídeo corto (render o generado con IA) se convierte en fotogramas que el scroll reproduce sobre un canvas. Usar cuando se pida un producto que gira, se desmonta o se revela al hacer scroll con calidad fotorrealista, o al elegir entre esta técnica y una escena 3D en tiempo real.
argument-hint: "[ruta del vídeo o descripción del plano]"
---

# Hero cinematográfico por fotogramas

Es la técnica de los sitios de producto donde el objeto parece 3D y se mueve con el scroll: en
realidad es vídeo prerenderizado, exportado a imágenes y pintado en un canvas 2D según el
progreso del scroll. No es interactivo, pero es fotorrealista y funciona en cualquier dispositivo.

| | Fotogramas (esta skill) | Tiempo real (`escena-3d`) |
|---|---|---|
| Aspecto | Fotorrealista | Estilizado o PBR limpio |
| Interacción | Solo avanzar y retroceder | Total (girar, configurar) |
| Peso | 3–12 MB de imágenes | Cientos de KB de código y modelo |
| Dispositivo | Cualquiera | Necesita WebGL |
| Cambios | Volver a generar el vídeo | Cambiar código |

## Origen de esta skill

El usuario pidió reproducir el flujo de un tutorial en vídeo (Claude + Higgsfield). **El vídeo no
pudo verse desde este entorno**: solo se conocen su título y su descripción. El procedimiento se
basa en el flujo documentado públicamente para esa técnica y en la implementación propia que
está en el plugin de Hermes, probada con un vídeo generado con ffmpeg.

## Requisitos

- `ffmpeg` y `ffprobe` en el PATH.
- Un vídeo de 5–8 s, un solo plano continuo, sin cortes ni rampas de velocidad, sin texto ni
  logotipos incrustados, con el fondo del mismo color que la página.
- Si el vídeo se genera con un servicio de pago (por ejemplo Higgsfield): **decir cuántas
  imágenes y vídeos se van a generar y esperar un sí**. Ningún servidor de generación está
  configurado en este proyecto.

## Procedimiento

1. **Elegir un solo movimiento**: órbita lenta, acercamiento, despiece, ensamblaje o revelado.
   Escribirlo en una frase y confirmarlo.
2. **Igualar el fondo** con el token de fondo del sitio.
3. **Fotograma inicial** (y final, si hay transformación), 16:9. Revisarlo: sujeto entero,
   bordes limpios, sin texto. Un defecto aquí se multiplica por toda la secuencia. Las fórmulas
   de prompt están en `hermes/web-studio/skills/cinematic-scroll-hero/references/prompts.md`.
4. **Vídeo** imagen-a-vídeo, 1080p, sin audio. Guardarlo en `source/`, nunca en `public/`.
5. **Revisar el clip**: rechazar geometría que se deforma, parpadeo, fondo que deriva de color.
6. **Extraer fotogramas**, desde la raíz del repositorio:

   ```bash
   python3 hermes/web-studio/skills/cinematic-scroll-hero/scripts/extract_frames.py \
     apps/<sitio>/source/hero.mp4 --out apps/<sitio>/public/frames \
     --frames 120 --width 1920 --mobile-width 960 --quality 80
   ```
   Escribe `public/frames/manifest.json` y las secuencias `desktop/` y `mobile/` en WebP (JPEG si ffmpeg no
   tiene libwebp). Leer los avisos: si se pasa de presupuesto, bajar a 90 fotogramas, luego
   calidad 70, luego ancho 1600.
7. **Pintar en el canvas** según el progreso. Implementación probada, sin framework:
   `hermes/web-studio/skills/pro-website-builder/templates/site/src/hero/scrub-hero.js`
   (precarga progresiva, ajuste tipo `cover`, punto focal para vertical). En un sitio Next se
   porta a un componente cliente que lee el progreso del mismo almacén que usa la escena 3D.
   **No hay todavía un componente equivalente en `apps/demo`**: hay que escribirlo y probarlo.
8. **Textos en HTML** sobre el canvas, uno por momento del plano.
9. **Encuadre en móvil**: fijar el punto focal o generar un clip vertical.

## Presupuesto

| Concepto | Valor |
|---|---|
| Fotogramas | 90–150 |
| Secuencia de escritorio | ≤ 12 MB |
| Secuencia móvil | ≤ 5 MB |
| Primer fotograma | Es la imagen LCP: se carga con prioridad; el resto, después y por orden |
| Largo de la pista | 250–450 svh |

## Errores típicos

- Usar un `<video>` y mover `currentTime`: va a saltos y falla en servidores sin rangos de bytes.
- Fondo «casi» igual: se ve un rectángulo. Igualar el color exacto o difuminar los bordes.
- Cortes de cámara: el scroll va en los dos sentidos y al revés se nota.
- Quitar el camino de movimiento reducido: con esa preferencia se muestra un único fotograma.

## Comprobación

- `public/frames/manifest.json` existe y su `count` coincide con los archivos.
- Capturas al 0 %, 50 % y 100 % del hero muestran fotogramas distintos y su texto.
- Sin errores de consola ni 404 bajo `frames/`.
- A 390 px de ancho el sujeto sigue visible.
- Puerta de calidad (skill `control-calidad`).
