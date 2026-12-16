---
name: depuracion-web3d
description: Método de depuración para sitios con 3D, scroll y animación - pantalla negra, objetos negros, contexto WebGL perdido, tirones, fugas de memoria, errores de hidratación, ScrollTrigger desfasado, avisos de consola y violaciones de CSP, con las herramientas del estudio (Playwright, Chrome DevTools MCP, contadores de la escena). Usar cuando algo falle, se vea mal o vaya lento y la causa no sea evidente.
---

# Depuración

## Método

1. **Reproducir** con los pasos mínimos y anotar: navegador, tamaño de ventana, modo (completo
   o estático), build de producción o desarrollo.
2. **Mirar antes de suponer**: consola, red, captura, contadores de la escena.
3. **Acotar**: ¿ocurre sin la escena?, ¿sin el movimiento?, ¿en el build pero no en desarrollo?
   Partir el problema por la mitad cada vez.
4. **Una hipótesis, una comprobación** que la pueda desmentir.
5. **Arreglar la causa**, no el síntoma: no se silencia un aviso ni se añade una espera.
6. **Dejar una prueba** que habría detectado el fallo.
7. **Anotarlo** en `docs/errores-conocidos.md` si puede volver a pasar: síntoma, causa, arreglo, evidencia.

Antes de investigar, buscar el síntoma en `docs/errores-conocidos.md`: los fallos ya resueltos
en este proyecto están ahí con su arreglo verificado.

## Herramientas

| Necesito ver | Herramienta |
|---|---|
| Consola, excepciones, peticiones fallidas | `watchForProblems` en una prueba e2e; MCP `chrome-devtools` (`list_console_messages`, `list_network_requests`) |
| Qué hay en pantalla | `npm run capture`; MCP `playwright` (`browser_take_screenshot`, `browser_snapshot`) |
| Si la escena dibuja | `window.__<app>`: `frames` sube, `drawCalls` y `triangles` mayores que cero |
| Qué bloquea el hilo principal | MCP `chrome-devtools`: `performance_start_trace` / `performance_stop_trace` / `performance_analyze_insight` |
| Fugas | `renderer.info.memory`; dos `take_heapsnapshot` separados por varias navegaciones |
| Comportamiento del build real | `npm run build && npm run preview` (misma CSP y compresión que producción) |
| Documentación exacta de una API | `node_modules/next/dist/docs/`, `node_modules/three/`, MCP `pmndrs-docs` |

## Primer vistazo por síntoma

| Síntoma | Comprobar primero |
|---|---|
| Canvas negro o vacío | ¿`frames` sube? ¿El bucle está en `'never'`? ¿La cámara mira al objeto y este cae entre `near` y `far`? ¿Hay error de shader en consola? |
| Objetos metálicos negros | Falta mapa de entorno: un material PBR con `metalness` alto solo refleja |
| Todo se ve lavado u oscuro | Espacio de color de las texturas y `toneMapping` del renderer |
| Funciona en desarrollo y no en el build | CSP (mirar la consola del `preview`), import dinámico, variable `NEXT_PUBLIC_*` ausente al compilar |
| Aviso de hidratación | Algo del navegador leído durante el render: pasar a `useSyncExternalStore` |
| Tirón al aparecer la escena | Shaders compilando en el primer fotograma: precompilar antes de encender el bucle |
| Tirones al hacer scroll | `setState` por fotograma, objetos de three.js creados en `useFrame`, animar propiedades de layout, DPR sin tope |
| Animaciones que se disparan a destiempo | Posiciones medidas antes de cargar fuentes o imágenes: `ScrollTrigger.refresh()` |
| El contenido no aparece | Estaba oculto por CSS a la espera de JavaScript: los estados iniciales los pone el script |
| Scroll horizontal en móvil | Un elemento decorativo que se sale de su caja; medir `scrollWidth - clientWidth` |
| «Context lost» | Demasiados contextos o memoria de GPU agotada: liberar recursos, un solo canvas, pasar al modo estático |
| La memoria crece al navegar | Geometrías, texturas o render targets sin `dispose()`; listeners y tickers sin retirar |
| Aviso de three.js en consola | Leerlo entero: suele nombrar la API obsoleta o la extensión que falta |
| Petición bloqueada | CSP: un origen nuevo necesita su directiva en `scripts/security-headers.mjs` |

## En máquinas sin GPU

El render por software es lento y escribe un aviso propio del driver («GPU stall due to
ReadPixels»). Ni lo uno ni lo otro son fallos del sitio. Todo lo demás que aparezca en consola sí lo es.

## Cuándo parar y preguntar

Si tras dos hipótesis desmentidas la causa sigue sin aparecer, escribir lo que se sabe (qué se
probó, qué se descartó, qué queda) antes de seguir. Si el arreglo exige subir una dependencia
fijada, cambiar la arquitectura o relajar una regla de seguridad, se consulta.

## Referencias

- `docs/errores-conocidos.md` — fallos resueltos en este proyecto.
- `.claude/references/threejs-skills/skills/` — cada archivo termina con una sección de errores comunes.
