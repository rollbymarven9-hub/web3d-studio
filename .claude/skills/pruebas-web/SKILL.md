---
name: pruebas-web
description: Pruebas automatizadas para sitios con 3D - unitarias con Vitest, navegador con Playwright (WebGL en modo headless), accesibilidad con axe, métricas de laboratorio, modos de degradación y revisión visual con capturas. Usar al escribir, ejecutar o depurar pruebas, al preparar la estrategia de pruebas de un proyecto o cuando una prueba falle.
---

# Pruebas

Implementación de referencia: `apps/demo/tests/` (64 pruebas unitarias; 27 de navegador que se
ejecutan en dos perfiles y 22 de tamaños de pantalla solo en escritorio: 76 ejecuciones).
Procedimiento completo: `docs/pruebas.md`.

## Qué se prueba con qué

| Nivel | Herramienta | Qué cubre | Comando |
|---|---|---|---|
| Unitario | Vitest | Lógica pura de `src/lib`: matemáticas, poses, cámara, geometría | `npm run test:unit` |
| Navegador | Playwright sobre el **export de producción** | Escena, scroll, navegación, cabeceras, consola limpia | `npm run build && npm run test:e2e` |
| Accesibilidad | axe dentro de Playwright | WCAG 2.0/2.1/2.2 A y AA, modo completo y estático | incluido en e2e |
| Métricas | Playwright | LCP, CLS, bucle de render | incluido en e2e |
| Tamaños de pantalla | Playwright, perfil `desktop` con el viewport cambiado | El objeto no pisa el texto; cada capítulo cabe en el escenario; modo estático donde no cabe; girar el móvil | incluido en e2e (`viewports.spec.ts`) |
| Contraste sobre la escena | Script propio sobre el export | Contraste de cada línea de texto del héroe contra lo que se dibuja detrás, por tamaño y por punto del scroll | `npm run legibility` (a mano; no forma parte de la puerta) |
| Visual | Capturas | Composición por capítulo, escritorio y móvil | `npm run capture` y mirar las imágenes |

Las pruebas de navegador corren contra `out/` servido por `scripts/serve-out.mjs`, con la misma
compresión y las mismas cabeceras (CSP incluida) que producción. Probar contra `next dev` deja
pasar errores que solo existen en el build.

## WebGL en un navegador sin pantalla

`playwright.config.ts` lanza Chromium con
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.
Fuerzan el rasterizador por software también donde hay GPU, así que el resultado no depende de
la máquina (no se ha ejecutado en una con GPU). Consecuencias del render por software:

- Es lento: un solo worker y tiempos de espera generosos.
- El driver escribe un aviso («GPU stall due to ReadPixels»). Es el **único** mensaje de consola
  que se ignora, con una expresión regular estrecha y un comentario que lo explica
  (`tests/e2e/helpers.ts`). No ampliar ese filtro para tapar otro aviso.
- Los FPS no son representativos (skill `rendimiento-web`).

## Patrones

- **Consola limpia en todas las pruebas.** `test` y `expect` se importan de
  `tests/e2e/fixtures.ts`, no de `@playwright/test`. Su fixture `page` hace fallar la prueba si
  la página registró un error o aviso de consola, una excepción, una petición fallida o una
  respuesta ≥ 400. Lo que la prueba provoca a propósito (el 404, los chunks abortados) se afirma
  con `problemsOf(page)` y se retira; una página creada a mano se vigila con `watchForProblems`.
- **Qué scripts se piden.** `watchScripts(page)` antes de navegar y `onDemandScripts(page, …)`
  después: devuelve los scripts pedidos que el HTML no menciona, es decir, la escena 3D. En modo
  completo la lista no está vacía; en los modos estáticos tiene que estarlo.
- **Esperar al estado, no al reloj**, para saber que algo ha ocurrido: `waitForScene(page)`
  espera a `data-ready="true"` y a que `window.__orbe.frames` supere 5. `waitForTimeout` solo
  para lo que no tiene estado al que esperar: una ventana de medida (fotogramas, CLS), demostrar
  que algo **no** ocurre, o dejar asentarse una transición antes de pasar axe.
- **Comprobar el estado de la escena, no sus píxeles.** Los píxeles cambian entre GPU y
  rasterizador; `drawCalls`, `triangles`, `progress` y `finish` no. Lo mismo para saber dónde
  está el objeto: la escena publica su rectángulo y `copyClearance(page, wide)` devuelve la
  distancia entre ese rectángulo y el texto (negativa si lo pisa).
- **El contraste sí son píxeles, y por eso no es una prueba.** axe no puede calcular el
  contraste de un texto que tiene un canvas detrás (lo deja en «revisar»). Lo mide
  `scripts/legibility.mjs`: oculta los glifos, fotografía la página y compara el color de cada
  línea con lo que hay detrás, en mosaicos de 6 px. Se ejecuta a mano al cambiar texto, velo,
  cámara o colores del héroe; sale con código 1 si alguna línea baja de AA.
- **Mover el scroll por progreso**: `scrollStoryTo(page, 0.5)`; `settleStoryAt(page, 0.5)` además
  espera a que la cámara llegue.
- **Probar los tamaños incómodos, no solo los de catálogo.** Tableta apaisada (1024×768), ventana
  casi cuadrada (900×1000), móvil bajo (360×640), móvil tumbado (844×390, 667×375) y los tamaños
  justo a cada lado de un corte de CSS. Los defectos de composición de la demo estaban todos
  fuera de 1440×900 y del móvil del perfil.
- **Lo que decide qué se ve es una función pura** y se prueba con Vitest (`cameraAt`,
  `ringPose`, `buildRing`): rápido y determinista.

## Modos que siempre se prueban

`tests/e2e/fallbacks.spec.ts`:

| Modo | Cómo se simula | Qué se comprueba |
|---|---|---|
| Movimiento reducido | `page.emulateMedia({ reducedMotion: 'reduce' })` | Historia estática: sin canvas ni scroll suave, capítulos visibles, nada ligado al scroll, la escena no se descarga |
| Sin WebGL | `addInitScript` que anula `HTMLCanvasElement.prototype.getContext` para `webgl*` | Imagen fija, todo el contenido, nada ligado al scroll, la escena no se descarga |
| Ahorro de datos | `addInitScript` que hace que `navigator.connection.saveData` sea `true` | Lo mismo: la escena no se descarga |
| Sin JavaScript | Contexto nuevo con `javaScriptEnabled: false` | Todo el contenido sigue siendo legible |
| Un chunk propio no carga | `page.route(isAppChunk, (route) => route.abort())` | El guardián retira `data-js` enseguida: historia apilada y resto de la página legible |
| Los scripts cargan y nada se ejecuta | `route.fulfill` con cuerpo vacío y `page.clock` | Modo estático 3 s después del evento `load` |
| Los scripts tardan más de 10 s | Ruta que retiene los chunks y `page.clock.fastForward` | Modo estático a los 10 s; cuando la app por fin arranca, se queda en estático y no pide la escena |

`tests/e2e/viewports.spec.ts`:

| Modo | Cómo se simula | Qué se comprueba |
|---|---|---|
| Pantalla pequeña | `page.setViewportSize` (667×375, 844×390, 320×454…) | Historia estática y completa: el título empieza en la primera pantalla, todo se alcanza con scroll, la escena no se descarga |
| Justo por encima del corte | 800×416, 360×544, 320×616… | Sigue con scroll y cada capítulo cabe entre la cabecera y el borde inferior |
| Girar el móvil | Cambiar el viewport con la página abierta | De escenario a historia estática y de vuelta, con la escena dibujando otra vez |

## Configuración

- Proyectos `desktop` (1440×900) y `mobile` (Pixel 7).
- `outputDir: './test-results/playwright'`: Playwright vacía su carpeta de salida en cada
  ejecución y borraría los informes de la puerta de calidad y de Lighthouse.
- `--trace off` salvo para depurar un fallo concreto (`--trace on` en esa prueba).
- `@playwright/test` y `playwright-core` en la misma versión exacta: versiones mezcladas dan
  errores de tipos.
- `vitest.config.mts` (extensión `.mts`): evita el aviso de módulo ESM cargado como CommonJS.
- `-0` y `+0`: comparar ángulos con `Math.abs` o `toBeCloseTo`, no con `toEqual`.

## Límites

- Solo se ha probado **Chromium**. Firefox y WebKit no están instalados en el contenedor de la
  nube; antes de publicar, probar al menos Safari (móvil y escritorio) en un equipo real.
- Sin GPU real ni lector de pantalla: FPS, INP y lectura con voz quedan sin verificar aquí.

## Exploración manual con MCP

- `playwright`: navegar, hacer clic, leer el árbol de accesibilidad, capturar.
- `chrome-devtools`: consola, red, trazas de rendimiento, memoria.

Sirven para investigar; lo que se descubra se convierte en una prueba del repositorio.
`npm run mcp:test -- --deep` comprueba que ambos cargan la demo y que la escena dibuja.
