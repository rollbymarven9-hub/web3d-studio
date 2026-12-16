---
name: rendimiento-web
description: Medición y optimización de rendimiento en sitios con 3D - Core Web Vitals (LCP, CLS, INP), peso de JavaScript, FPS, memoria de GPU, carga progresiva y versiones para dispositivos limitados. Usar al medir un sitio, fijar presupuestos, investigar lentitud o tirones, o antes de una entrega.
---

# Rendimiento

## Objetivos

| Métrica | Objetivo | Nota |
|---|---|---|
| LCP | ≤ 2,5 s | En condiciones de referencia (móvil medio, red 4G) |
| CLS | ≤ 0,1 | |
| INP | ≤ 200 ms | Solo se mide bien con usuarios reales o interacciones grabadas |
| Fluidez | 60 FPS en dispositivos capaces | Aspiración, no garantía |

Son objetivos. Se miden, y cada desviación se documenta con su causa. Nunca se escribe una cifra
que no haya salido de una medición.

## Cómo se mide aquí

| Qué | Comando o herramienta | Resultado |
|---|---|---|
| Lighthouse: móvil, escritorio y control sin WebGL | `npm run lighthouse` (en la app) | `test-results/lighthouse/summary.json` e informes HTML |
| LCP, CLS y bucle de render en prueba | `tests/e2e/vitals.spec.ts` | Sale en el informe de Playwright |
| Peso del JavaScript por chunk | Tamaños en `out/_next/static/chunks/` tras `npm run build` | Inicial frente a diferido |
| Peso total y avisos | Desde la raíz: `python3 hermes/web-studio/skills/website-launch-qa/scripts/audit_site.py apps/<sitio>/out` | La demo da siempre el aviso `js-weight` (1 598 KB sin comprimir frente a 900): es three.js. Se juzga por lo comprimido y por qué parte es inicial |
| Traza, memoria, red | MCP `chrome-devtools`: `performance_start_trace` / `performance_stop_trace`, `take_heapsnapshot`, `list_network_requests`, `lighthouse_audit` | En la conversación |
| Contadores de la escena | `window.__<app>` (frames, drawCalls, triangles, dpr) | En pruebas o por MCP |

### Límite conocido: máquinas sin GPU

En contenedores y CI, Chromium dibuja WebGL con SwiftShader (CPU). Cada fotograma es una tarea
larga, así que **el tiempo de bloqueo, la puntuación de rendimiento y los FPS no representan a
un dispositivo real**. Por eso el script de Lighthouse hace una tercera pasada con el 3D
desactivado: la diferencia entre ambas es el coste del rasterizador, no del sitio. Las cifras de
FPS e INP solo valen si se miden en hardware con GPU:

```bash
npm run build && npm run lighthouse      # en un equipo con GPU, sin SOFTWARE_GL
```

## Palancas, por orden de impacto

1. **No cargar el 3D antes del primer pintado.** Chunk diferido con `next/dynamic` y póster
   debajo: el LCP es el texto o el póster, no el canvas.
2. **No cargar el 3D a quien no lo va a ver**: movimiento reducido, sin WebGL, `Save-Data`.
3. **Compilar shaders antes del primer fotograma** (`compileAsync` cuando existe).
4. **Apagar el bucle** fuera de pantalla (`frameloop="never"` según un `IntersectionObserver`).
   Con la pestaña oculta lo para el navegador, que deja de llamar a `requestAnimationFrame`.
5. **Resolución adaptativa** con `PerformanceMonitor`; el tope de DPR es 2.
6. **Recortar dependencias del chunk 3D**: sustituir ayudas grandes de Drei por código propio
   cuando solo se usa una parte (el entorno propio ahorró 70 KB sin comprimir, 25 KB con gzip:
   medido al hacer el cambio, no se ha vuelto a medir).
7. **Fuentes locales con `next/font`**: sin petición a terceros ni salto de layout.
8. **Reservar espacio** de todo lo que llega tarde (canvas, imágenes). En la demo el CLS medido
   es 0 en `tests/e2e/vitals.spec.ts` y 0,02 en la pasada de Lighthouse sin WebGL.
9. **Compresión** Brotli o gzip y caché inmutable para `/_next/static/`.
10. **Modelos y texturas** comprimidos (skill `modelos-3d`).

## Presupuestos de partida

| Concepto | Presupuesto |
|---|---|
| JavaScript inicial (gzip) | ≤ 200 KB |
| Chunk 3D diferido (gzip) | ≤ 250 KB |
| CSS (gzip) | ≤ 15 KB |
| Peticiones a otros orígenes | 0 |
| Draw calls / triángulos | < 100 / < 200 000 en móvil |

Los valores reales de la demo están en `docs/informes/informe-final.md`.

## Memoria de GPU

- `renderer.info.memory` (geometrías, texturas) debe estabilizarse; si crece al navegar, hay fuga.
- Liberar con `dispose()` todo lo creado a mano; un `WebGLRenderTarget` olvidado no lo recoge nadie.
- Un contexto por página. La sonda de WebGL libera el suyo (`WEBGL_lose_context`).
- Para confirmar una fuga: dos `take_heapsnapshot` separados por varias navegaciones.

## Método

1. Medir y anotar la cifra de partida con su método.
2. Buscar el mayor cuello de botella en la traza, no el más fácil de arreglar.
3. Cambiar una cosa.
4. Volver a medir con el mismo método. Si no mejora, deshacer.
5. Añadir una prueba o un presupuesto que impida la regresión.

## Referencias incluidas

En `.claude/references/` (inglés, fijadas por commit):

- `web-quality-skills/skills/performance/SKILL.md` y `references/MEASUREMENT.md`, `references/RUM.md`.
- `web-quality-skills/skills/core-web-vitals/SKILL.md` y `references/LCP.md`, `INP.md`, `CLS.md`.
- `threejs-skills/skills/threejs-performance/SKILL.md` — draw calls, instancing, LOD, sombras.
- `gsap-skills/skills/gsap-performance/SKILL.md`.
