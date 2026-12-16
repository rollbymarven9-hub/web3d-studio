# Errores conocidos y arreglos verificados

Cada entrada es un fallo que ocurrió de verdad en este proyecto, con la causa encontrada y el
arreglo que se comprobó. Antes de depurar algo, buscar aquí el síntoma. Al resolver un fallo que
puede repetirse, añadir su entrada (plantilla al final).

Un arreglo «verificado» es uno cuya comprobación se ejecutó. Lo que solo se sospecha no entra.

## Compilación y tipos

### `Cannot find name 'LayoutProps'` en una copia recién creada

- **Síntoma:** `npm run typecheck` falla con
  `src/app/layout.tsx(46,50): error TS2304: Cannot find name 'LayoutProps'` en un sitio recién
  creado con `npm run new:site`, antes de compilarlo.
- **Causa:** Next.js genera los tipos de ruta (`LayoutProps`, `PageProps`) al arrancar `next dev`,
  `next build` o `next typegen`. En una copia limpia todavía no existen.
- **Arreglo:** el script es `next typegen && tsc --noEmit`.
- **Verificado:** copia nueva, `npm ci`, `npm run typecheck` sin build previo → código 0.

### Aviso «Next.js inferred your workspace root» al compilar o arrancar

- **Síntoma:** `next dev` y `next build` avisan: `Next.js inferred your workspace root, but it may
  not be correct. We detected multiple lockfiles…`.
- **Causa:** el repositorio tiene un `package-lock.json` en la raíz (servidores MCP) y otro en la
  app. Next.js toma la carpeta del más alto como raíz.
- **Arreglo:** `turbopack.root: __dirname` en `next.config.ts`, como indica
  `node_modules/next/dist/docs/app/api-reference/config/next-config-js/turbopack.md`.
- **Verificado:** `npm run build` y `npm run dev` sin el aviso.
- **Ojo:** tras cambiar `turbopack.root` hay que borrar `.next/`. Con la caché anterior, el primer
  build escribió una carpeta `apps/demo/apps/demo/.next/` que ESLint analizó como código (36
  errores). Con `.next/` limpio no ocurre.

### La regla `react-hooks/set-state-in-effect` rechaza leer el navegador en un efecto

- **Síntoma:** ESLint marca un `setState` dentro de `useEffect` al detectar movimiento reducido o
  soporte de WebGL.
- **Causa:** el patrón `useState` + `useEffect` provoca un render de más y un parpadeo al hidratar.
- **Arreglo:** `useSyncExternalStore` con un valor de servidor fijo (`src/lib/use-capabilities.ts`).
  No se desactiva la regla.
- **Verificado:** `npm run lint` limpio.

## Escena 3D

### Aviso de consola `THREE.Clock` con three r183 o posterior

- **Síntoma:** las pruebas de navegador fallan por un aviso de obsolescencia de `THREE.Clock`.
- **Causa:** three lo marca obsoleto desde r183 y React Three Fiber 9.8.2 lo sigue usando.
- **Arreglo:** `three` y `@types/three` fijados en `0.182.0` exacto (ADR-0001). No se filtra el
  aviso.
- **Verificado:** 76 de 76 ejecuciones de navegador superadas con `0.182.0`.

### Aviso de three.js al precompilar shaders sin `KHR_parallel_shader_compile`

- **Síntoma:** aviso de consola al llamar a `gl.compileAsync` en Safari o con render por software.
- **Causa:** la extensión no existe en esos entornos y three avisa al pedirla.
- **Arreglo:** comprobar `gl.extensions.has('KHR_parallel_shader_compile')`; si falta, usar
  `gl.compile` (`StoryCanvas.tsx`).
- **Verificado:** consola limpia en las pruebas con SwiftShader. En Safari, sin verificar.

### La escena no arranca en Chromium sin GPU

- **Síntoma:** en un contenedor, la página se queda en modo estático y las pruebas que esperan a
  la escena agotan el tiempo.
- **Causa:** Chromium sin GPU no crea contexto WebGL salvo que se le permita el rasterizador por
  software.
- **Arreglo:** `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader
  --ignore-gpu-blocklist` (ya en `playwright.config.ts`). Para Lighthouse y los servidores MCP,
  `SOFTWARE_GL=1` (`npm run gate:ci`).
- **Verificado:** la escena dibuja (17 llamadas de dibujo, 18 274 triángulos) en el contenedor.
- **Ojo:** con SwiftShader, FPS, tiempo de bloqueo y puntuación de rendimiento no valen como medida.

### Mensaje `GPU stall due to ReadPixels` en consola

- **Síntoma:** aviso `GL Driver Message … GPU stall due to ReadPixels` en cada prueba con WebGL.
- **Causa:** lo emite el controlador de SwiftShader al componer cada fotograma. No sale con GPU.
- **Arreglo:** un único filtro, exacto, en `tests/e2e/helpers.ts` (`SOFTWARE_GL_NOISE`).
- **Verificado:** las pruebas siguen fallando ante cualquier otro aviso.
- **Ojo:** ese filtro no se amplía. Un aviso nuevo se arregla en su origen.

### El objeto 3D queda debajo del texto en tamaños de pantalla que las pruebas no cubren

- **Síntoma:** en tabletas apaisadas, ventanas casi cuadradas y móviles pequeños, el texto del
  héroe se dibuja encima del metal pulido y no se lee. Medido sobre los píxeles antes del
  arreglo: 168 medidas en 12 tamaños, 32 por debajo de la razón de WCAG 1.4.3 (28 de texto
  normal y 4 de texto grande) en 8 de los 12 tamaños. Lo peor: 1,01:1 a 360 × 640 (etiqueta de
  12 px) y 1,59:1 a 1180 × 820 (párrafo), con 4,5:1 exigido. A 1024 × 768 fallaban 7 de 14.
- **Causa:** el encuadre eran constantes por proporción de pantalla, ajustadas mirando los dos
  tamaños de las pruebas (1440 × 900 y 390 × 844). No sabían dónde estaba el texto. Ninguna
  prueba miraba píxeles, y axe no calcula el contraste de un texto que está sobre un `<canvas>`.
- **Arreglo:** el héroe mide el sitio que deja el texto y `stageFrame` (`src/lib/story.ts`)
  encuadra el objeto en él; el velo queda como red de seguridad (ADR-0012).
- **Verificado:** `tests/unit/story.test.ts` (grupo «stage frame»), `tests/e2e/viewports.spec.ts`
  («el objeto 3D no queda debajo del texto», siete tamaños) y `npm run legibility` con los
  mismos 12 tamaños: 168 medidas, ninguna por debajo; lo peor, 7,74:1. Las tablas de antes y
  después están en `docs/informes/evidencia/legibilidad-heroe.md`.
- **Ojo:** el control de calidad no mide contraste sobre la escena. Tras tocar el encuadre, el
  velo, los colores o el texto del héroe hay que lanzar `npm run legibility` (dentro de la app,
  después de `npm run build`). Un tamaño de pantalla nuevo se añade a esa orden, no se supone.

### El héroe se queda en modo estático después de girar el móvil y volver

- **Síntoma:** un móvil en vertical muestra la escena; al ponerlo en horizontal pasa a la
  historia estática (correcto) y al volver a vertical se queda en `data-mode="still"`, sin 3D.
- **Causa:** al desmontar el `<Canvas>`, React Three Fiber libera el renderer y llama a
  `forceContextLoss()` (`disposeRenderer`, en `node_modules/@react-three/fiber/dist/`). El
  navegador lo comunica con `webglcontextlost`, igual que una avería, y el héroe lo anotaba como
  fallo definitivo de WebGL.
- **Arreglo:** `StoryCanvas.tsx` lleva una referencia `mounted`. Una pérdida de contexto con el
  lienzo ya desmontado se ignora, y `onGone` devuelve el póster hasta que la escena nueva avisa.
- **Verificado:** `viewports.spec.ts`, «girar el móvil: del escenario a la historia estática y
  de vuelta»: tras volver hay un `<canvas>`, `data-mode="scroll"` y la escena responde al scroll.

## Animación y scroll

### El ScrollTrigger del héroe sigue vivo en modo estático

- **Síntoma:** nada visible. Con movimiento reducido, sin WebGL o con ahorro de datos, el atributo
  `data-active-chapter` de la historia cambiaba al hacer scroll (0 → 3), señal de que un
  ScrollTrigger seguía midiendo y provocando renders en el modo que no debe tener nada ligado al
  scroll.
- **Causa:** la página se hidrata en modo `scroll` y pasa a `still` un instante después. `useGSAP`
  con `dependencies` y sin `revertOnUpdate` solo revierte al desmontar (`@gsap/react` 2.1.2,
  `deferCleanup` en su código): lo creado con el valor anterior de la dependencia sigue vivo.
- **Arreglo:** `{ dependencies: [still], revertOnUpdate: true }` en
  `apps/demo/src/components/story/StoryHero.tsx`.
- **Verificado:** `expectStoryIgnoresScroll` en `apps/demo/tests/e2e/fallbacks.spec.ts` falla en
  los 6 casos sin el arreglo (recibía `"2"` o `"3"`) y pasa con él.
- **Ojo:** todo `useGSAP` con `dependencies` lleva `revertOnUpdate: true`. Las pruebas de modos
  alternativos anteriores no lo detectaban porque solo miraban lo que se ve.

### Aviso `GSAP target  not found` en una página sin nada que revelar

- **Síntoma:** en la página 404 la consola mostraba `GSAP target  not found. https://gsap.com`.
- **Causa:** `MotionRoot` llamaba a `gsap.set(reveals, …)` con una lista vacía. Pasa en
  cualquier página que no tenga elementos `data-reveal` por debajo del pliegue; la portada
  siempre tiene alguno, por eso no se veía.
- **Arreglo:** `if (reveals.length > 0)` alrededor de `gsap.set` y `ScrollTrigger.batch` en
  `apps/demo/src/components/motion/MotionRoot.tsx`.
- **Verificado:** la prueba del 404 exige que la única línea de consola sea la del propio 404;
  fallaba con el aviso y pasa sin él.
- **Ojo:** lo destapó exigir consola limpia en todas las pruebas y no solo en cuatro. GSAP avisa
  siempre que recibe una lista de objetivos vacía: comprobar la longitud antes de animar una
  selección que puede no existir.

### El movimiento de la página no se rehace al navegar entre rutas

- **Síntoma:** al llegar a otra ruta con `<Link>`, lo marcado con `data-reveal` no entra con
  animación y la cabecera no recibe `data-scrolled`. Sin error en consola.
- **Causa:** `MotionRoot` vive en el layout, que no se desmonta al navegar en el cliente. Su
  `useGSAP` resolvía los selectores una sola vez: en la ruta nueva no registraba nada y seguían
  vivos los disparadores de la anterior.
- **Arreglo:** `usePathname()` como dependencia y `revertOnUpdate: true` en
  `apps/demo/src/components/motion/MotionRoot.tsx`.
- **Verificado:** con una segunda ruta temporal y navegación por `<Link>`. Sin el arreglo, el
  elemento `data-reveal` bajo el pliegue tenía opacidad «1» (nadie lo había registrado) y la
  cabecera no tenía `data-scrolled`; con él, opacidad «0» a la espera de entrar y
  `data-scrolled="true"`. La ruta temporal se borró después.
- **Ojo:** la demo tiene una sola ruta y no queda una prueba permanente de esto. El primer sitio
  con dos rutas debe añadirla. Desde la página 404 no sirve: ese enlace recarga el documento.

## Estilos y accesibilidad

### Los capítulos del héroe quedan ocultos si la aplicación no arranca

- **Síntoma:** con JavaScript activado pero sin aplicación (un script propio que no carga, o que
  carga y no se ejecuta), solo se lee el primer capítulo del héroe. Los otros tres están en el
  HTML con opacidad 0.
- **Causa:** el CSS del modo scroll apila los capítulos ocultos y esperaba a JavaScript para
  traerlos. La única red era `@media (scripting: none)`, que solo cubre JavaScript desactivado.
- **Arreglo:** guardián de arranque (`apps/demo/src/lib/boot.ts`, ADR-0011): `<html data-js>`
  mientras la aplicación está en camino, y la variante `still` cuando el atributo falta.
- **Verificado:** `fallbacks.spec.ts`, grupo «la aplicación no arranca». Con los scripts vacíos
  el capítulo «eje» tiene opacidad 0 mientras `data-js="loading"`, y la historia se lee completa
  3 s después de `load`.
- **Ojo:** todo CSS que oculte contenido a la espera de JavaScript depende de `data-js`. React
  escribe el script del guardián detrás de la hoja de estilos y de los scripts asíncronos: puede
  no ver un fallo muy temprano, y para eso están los plazos de 3 s y 10 s.

### Objetivos táctiles por debajo de 44 px

- **Síntoma:** el botón de la cabecera medía 40 px de alto y los del índice de capítulos, 44 × 32.
- **Causa:** `.button-outline` rebajaba el `min-height` de `.button`; el índice tenía ancho y alto
  distintos según la orientación.
- **Arreglo:** se quitó la excepción en `globals.css` y los botones del índice miden
  2,75 rem × 2,75 rem en `story.css`.
- **Verificado:** `a11y.spec.ts` mide todos los controles (44 px o más) y los enlaces de texto
  (24 px o más) en escritorio y móvil.

### `@variant still` sobre un pseudo-elemento genera un selector inválido

- **Síntoma:** la regla del modo estático no se aplica a un `::after`.
- **Causa:** la variante tiene que envolver al elemento, no al pseudo-elemento.
- **Arreglo:** `.elemento { @variant still { &::after { … } } }` (`story.css`).
- **Verificado:** `fallbacks.spec.ts` superado en los dos perfiles (escritorio y móvil).

### Scroll horizontal en móvil en el modo estático

- **Síntoma:** la página se desplaza de lado en pantallas estrechas.
- **Causa:** un fondo decorativo con `inset` negativo se salía de su caja.
- **Arreglo:** el fondo se queda dentro de su caja (`.story-backdrop` en `story.css`).
- **Verificado:** `horizontalOverflow(page) <= 0` en `fallbacks.spec.ts`, `page.spec.ts` y
  `story.spec.ts`, en los perfiles de escritorio y móvil.

### Contraste insuficiente en el texto que se ilumina con el scroll

- **Síntoma:** axe marca `color-contrast` en las palabras aún no iluminadas.
- **Causa:** opacidad inicial demasiado baja.
- **Arreglo:** suelo de opacidad 0,42, unos 3,5:1 sobre el fondo de la demo (`MotionRoot.tsx`).
- **Verificado:** `a11y.spec.ts` sin infracciones.
- **Ojo:** el valor depende de los colores. Con otra paleta hay que recalcularlo.

### Un capítulo del héroe queda cortado en pantallas bajas

- **Síntoma:** con el móvil en horizontal, en un móvil muy estrecho o con la página ampliada al
  200 %, el final de un capítulo (los botones, el selector de acabado) queda fuera de la
  pantalla y no hay forma de desplazarse hasta él. Medido antes del arreglo, con letra de 16 px:

  | Pantalla | Alto del escenario | Capítulo más alto | Alto que pedía el contenido |
  |---|---|---|---|
  | 667 × 375 | 375 px | 398 px | 526 px |
  | 844 × 390 | 390 px | 294 px | 422 px |
  | 568 × 320 | 320 px | 420 px | 548 px |
  | 660 × 560 | 560 px | 501 px | 629 px |
  | 280 × 480 | 480 px | 441 px | 501 px |

- **Causa:** el escenario es `position: sticky` y mide una pantalla. La fila de su rejilla era
  `1fr`, que crece con el contenido: el capítulo se salía del escenario, que lo recorta, y un
  elemento fijado no se puede desplazar.
- **Arreglo:** en las pantallas donde el capítulo más alto no cabe, la historia se muestra
  estática (ADR-0013): la lista `SMALL_STAGE` de `src/lib/story.ts`, que la variante `still` de
  `src/app/theme.css` repite. La fila de la rejilla pasa a `minmax(0, 1fr)`.
- **Verificado:** `viewports.spec.ts`, «cada capítulo cabe en el escenario» (ocho tamaños, los
  más pequeños que conservan el escenario) e «historia estática y completa» (seis tamaños).
  Medido después: a 800 × 416 los capítulos van del píxel 80 al 396 de un escenario de 416; a
  932 × 430, del 84 al 378; a 360 × 544, del 121 al 484; a 320 × 616, del 139 al 556. Y
  667 × 375, 844 × 390, 799 × 600, 360 × 543, 320 × 615, 683 × 325 y 320 × 180 se muestran en
  modo estático.
- **Ojo:** los límites están medidos con este texto y esta tipografía. Con otro texto, la
  prueba «cada capítulo cabe en el escenario» falla y hay que mover la lista en los dos archivos
  (`tests/unit/small-stage.test.ts` comprueba que siguen iguales).

### Una línea recta cruza el fondo del héroe donde empieza el velo del texto

- **Síntoma:** una línea recta apenas visible atraviesa el fondo liso justo donde empieza el
  degradado que oscurece la zona del texto. En una fila de píxeles (1024 × 768, y = 120, un
  píxel de cada cuatro), los valores pasaban de `10,8,6` a `11,9,7` en x = 548 y seguían así
  hasta el final de la fila medida (x = 640).
- **Causa:** una capa translúcida cambia en un nivel (de 256) el color de lo que tiene debajo
  en cuanto su alfa deja de ser cero, por pequeña que sea. El velo empezaba dentro del
  escenario, así que su borde se veía sobre un fondo sin textura.
- **Arreglo:** el velo cubre todo el escenario (que lo recorta) y su alfa nunca baja de 0,008
  (`.story-chapter::before` en `src/app/story.css`). Sin borde dentro del escenario no hay línea.
- **Verificado:** la misma fila después del cambio: `10,8,6` sin escalón desde x = 532 hasta
  el final de la fila medida (x = 700).
- **Ojo:** medido con WebGL por software. En una GPU real, sin verificar. La regla general está
  en `docs/convenciones.md`: una capa translúcida no termina dentro de una zona lisa.

### Un ajuste de `@media` no se aplica porque está escrito antes que la regla base

- **Síntoma:** en pantallas apaisadas y bajas el selector de acabado conservaba su margen
  superior de 1,75 rem aunque el bloque `@media` de pantallas bajas le ponía 0,9 rem.
- **Causa:** el bloque `@media` estaba antes que la regla base de `.finish-picker`. Con la misma
  especificidad gana la regla que aparece después.
- **Arreglo:** los ajustes de pantallas bajas van al final de los estilos del capítulo
  (`/* Short screens */` en `src/app/story.css`), después de todas las reglas base.
- **Verificado:** margen superior calculado de `.finish-picker` con el build actual: 14,4 px
  (0,9 rem) a 932 × 430 y a 1024 × 500; 17,6 px a 390 × 664; 28 px a 1440 × 900.

### Los enlaces de la cabecera pierden contraste cuando pasa algo claro por debajo

- **Síntoma:** tras el primer scroll y con una superficie blanca bajo la cabecera (peor caso
  sintético: una hoja blanca colocada justo debajo de ella), el enlace «Manifiesto» medía
  3,65:1 a 1440 × 900 y a 1024 × 768, con 4,5:1 exigido.
- **Causa:** el fondo de la cabecera tras el scroll era el color de la página al 74 % con
  desenfoque: lo que pasa por debajo se transparentaba.
- **Arreglo:** el fondo pasa al 92 % (`.site-header[data-scrolled='true']` en
  `src/app/globals.css`).
- **Verificado:** la misma medida con el build nuevo: 6,89:1 a 1440 × 900 y a 1024 × 768, y
  14,08:1 a 390 × 664, donde solo quedan la marca y el botón.
- **Ojo:** la demo es oscura y no tiene nada blanco que pase bajo la cabecera: el fallo se midió
  forzando el caso. Importa en los sitios creados a partir de ella, que pueden llevar fotos o
  tarjetas claras. La medida se hizo con un script de la sesión, no con `npm run legibility`.

## Pruebas

### Playwright borra los informes del control de calidad

- **Síntoma:** desaparecen `test-results/gate-*.log` y los informes de Lighthouse tras las pruebas.
- **Causa:** Playwright vacía su carpeta de salida en cada ejecución.
- **Arreglo:** `outputDir: './test-results/playwright'` en `playwright.config.ts`.
- **Verificado:** los registros del control de calidad sobreviven a las pruebas de navegador.

### Las pruebas no arrancan tras instalar otra versión de Playwright

- **Síntoma:** Playwright no encuentra su navegador, o hay errores de tipos entre
  `@playwright/test` y `playwright-core`.
- **Causa:** cada versión espera una revisión concreta de Chromium y el contenedor solo trae la de
  la 1.63.0.
- **Arreglo:** ambos paquetes en `1.63.0` exacto (ADR-0009). En otra máquina:
  `npx playwright install chromium`.
- **Verificado:** 76 de 76 ejecuciones superadas con el Chromium preinstalado.

### Una prueba unitaria falla por `-0`

- **Síntoma:** `expect(valor).toBe(0)` falla aunque el valor sea cero.
- **Causa:** `0 * negativo` es `-0`, y `toBe` distingue `-0` de `+0`.
- **Arreglo:** `toBeCloseTo(0, 10)` (`tests/unit/story.test.ts`).
- **Verificado:** las 64 pruebas unitarias superadas.

### Lighthouse falla de forma intermitente y el paso se daba por bueno

- **Síntoma:** una de las ejecuciones de Lighthouse termina con un error de traza
  (`NO_NAVSTART`) en una máquina cargada; el control de calidad seguía en verde.
- **Causa:** Lighthouse pierde a veces el inicio de la traza. El script no comprobaba su código de
  salida.
- **Arreglo:** un reintento por ejecución y código de salida distinto de cero si aun así falla
  (`scripts/lighthouse.mjs`).
- **Verificado:** las tres ejecuciones (móvil, escritorio y control sin WebGL) completas tras el
  cambio.

### Con JavaScript desactivado falla una petición con motivo «csp»

- **Síntoma:** en la prueba sin JavaScript, `requestfailed` informa de
  `/_next/static/chunks/<hash>.js — csp`.
- **Causa:** con los scripts desactivados, Chromium empieza a descargar el
  `<link rel="preload" as="script">` de la página y lo rechaza, etiquetando el motivo como
  «csp». No es la política del sitio: ese mismo archivo carga en todas las pruebas con
  JavaScript, bajo la misma cabecera.
- **Arreglo:** ninguno en el sitio. La prueba afirma que las únicas peticiones fallidas son
  exactamente los `preload` de script del documento (`tests/e2e/fallbacks.spec.ts`).
- **Verificado:** el HTML exportado tiene un solo `preload` de script y coincide con la petición
  rechazada; la prueba pasa en los dos perfiles.
- **Ojo:** no se añade ese motivo al filtro general de `helpers.ts`: un «csp» en una prueba con
  JavaScript sí sería un fallo real.

## Herramientas y entorno

### El enlace de la página 404 recarga el documento en un export estático

- **Síntoma:** una prueba que esperaba navegación en el cliente desde la 404 a la portada perdía
  el estado que había dejado en `window`.
- **Causa:** al pulsar un `<Link href="/">` en la página servida con estado 404, Next.js 16.5.2
  pide el documento entero. Visto en la red: `GET /` de tipo documento.
- **Arreglo:** ninguno; es correcto. La prueba afirma lo que ocurre: tras el clic, la portada
  carga y su escena dibuja (`page.spec.ts`).
- **Ojo:** la navegación en el cliente se prueba entre dos rutas reales, no desde la 404.

### `fetch` de Node no sale por el proxy del contenedor

- **Síntoma:** los scripts que llaman a servicios remotos fallan por red en la sesión en la nube.
- **Causa:** el `fetch` integrado de Node no usa `HTTPS_PROXY` salvo con `NODE_USE_ENV_PROXY=1`.
- **Arreglo:** `scripts/mcp/smoke-test.mjs` y `scripts/vendor-skills.mjs` se relanzan con esa
  variable cuando detectan un proxy.
- **Verificado:** prueba del servidor remoto `pmndrs-docs` superada desde el contenedor.

### El proxy rechaza un servidor MCP remoto

- **Síntoma:** la conexión a un host nuevo se rechaza con «Host not in allowlist».
- **Causa:** la política de red del entorno en la nube solo permite los hosts de su lista.
- **Arreglo:** el usuario aprueba añadir el host exacto al entorno. Así se añadieron
  `docs.pmnd.rs` y `mcp.context7.com`.
- **Ojo:** nunca se desactiva la verificación TLS ni se quita el proxy.

### Chrome no arranca como `root`

- **Síntoma:** el servidor MCP de Chrome DevTools o el de Playwright no abren navegador en el
  contenedor.
- **Causa:** Chrome se niega a ejecutarse como `root` con su sandbox.
- **Arreglo:** `scripts/mcp/launch.mjs` desactiva el sandbox solo si el proceso es `root` en
  Linux. En una máquina normal el sandbox sigue activo.
- **Verificado:** `npm run mcp:test -- --deep` → 3 de 3 servidores.

### El servidor MCP de Playwright abre Chromium sin sandbox en Linux aunque no sea `root`

- **Síntoma:** ninguno visible. En la línea de órdenes del Chromium que abre `@playwright/mcp`
  aparece `--no-sandbox` con cualquier usuario.
- **Causa:** en Linux, `@playwright/mcp` 0.0.87 desactiva el sandbox cuando usa el Chromium que
  instala Playwright (`validateBrowserConfig` en `playwright-core`). El lanzador solo le indicaba
  el sandbox a `chrome-devtools`, así que la regla «sin sandbox solo como root» no se cumplía.
- **Arreglo:** `scripts/mcp/launch.mjs` pasa a `@playwright/mcp` `--sandbox` (usuario normal) o
  `--no-sandbox` (root en Linux).
- **Verificado:** con el usuario `nobody`, prueba profunda de los dos servidores superada y
  ninguna línea de órdenes de Chromium con `--no-sandbox`; como root, 3 de 3 servidores
  (`docs/informes/evidencia/mcp-sandbox.md`).
- **Ojo:** si el sandbox no puede arrancar en una máquina, el navegador no abre y el error lo
  dice. No se desactiva desde el lanzador. En macOS y Windows: leído, no ejecutado.

### Las herramientas de página de Chrome DevTools MCP exigen `pageId`

- **Síntoma:** una llamada a `evaluate_script`, `take_screenshot` o `performance_start_trace` sin
  `pageId` no es válida.
- **Causa:** en la versión 1.16.0 el esquema de cada herramienta de página lo marca obligatorio.
- **Arreglo:** abrir con `new_page` (o consultar `list_pages`) y pasar ese `pageId`.
- **Verificado:** traza de rendimiento completa a través del servidor (LCP 171 ms, CLS 0,00 en
  local, sin limitación de red ni de CPU).

### Las cifras de la escena salen a cero en una prueba

- **Síntoma:** `window.__orbe` devuelve 0 llamadas de dibujo justo después de cargar.
- **Causa:** las cifras se actualizan cada 15 fotogramas; se leían antes de que la escena dibujara.
- **Arreglo:** esperar a `ready` y a un mínimo de fotogramas (`waitForScene` en las pruebas;
  `ready && frames >= 30` en `scripts/mcp/smoke-test.mjs`). Nunca una espera fija.
- **Verificado:** prueba profunda de MCP estable.

### Una skill usa `${CLAUDE_PROJECT_DIR}` y el comando no encuentra el archivo

- **Síntoma:** un comando de una skill escrito como `python3 "${CLAUDE_PROJECT_DIR}/…"` busca el
  archivo en `/…`.
- **Causa:** esa variable no existe en la shell de la herramienta Bash (comprobado en esta sesión).
  Solo se usa en `.mcp.json`, con valor por defecto: `${CLAUDE_PROJECT_DIR:-.}`.
- **Arreglo:** en skills, agentes y documentación, las rutas se escriben desde la raíz del
  repositorio. `npm run env:check` falla si la variable reaparece.
- **Verificado:** `npm run env:check` sin errores; el extractor de fotogramas responde a `--help`
  con la ruta nueva.

### Claude Code ignora los permisos del proyecto o deja los servidores «Pending approval»

- **Síntoma:** `Ignoring 9 permissions.allow entries from .claude/settings.json: this workspace
  has not been trusted`, y `claude mcp list` muestra los servidores pendientes de aprobación.
- **Causa:** nadie ha aceptado todavía el diálogo de confianza de esa carpeta en esa máquina.
- **Arreglo:** abrir `claude` en la raíz del repositorio y aceptarlo. Lo decide el usuario.
- **Ojo:** no se edita `~/.claude.json` a mano para saltarse el diálogo.

### Context7 responde pero no sirve sin clave

- **Síntoma:** `initialize` y `tools/list` funcionan; cualquier consulta devuelve
  «Monthly quota exceeded».
- **Causa:** el servicio limita el uso sin clave.
- **Arreglo:** fuera de `.mcp.json` (ADR-0007). Se puede añadir con una clave propia.
- **Verificado:** `docs/informes/evidencia/mcp-smoke-test-context7-sin-clave.json`.

## Plugin de Hermes (plantilla de sitio)

Fallos de la plantilla que usa la herramienta `web_studio_scaffold`
(`hermes/web-studio/skills/pro-website-builder/templates/site/`). En esta sección, las rutas que
empiezan por `src/` parten de esa carpeta. Las medidas de contraste se hicieron con
`hermes/tests/hero-contrast.mjs` sobre un sitio creado con `scaffold.py` y compilado, con la
paleta y los textos de ejemplo. Tablas completas y método:
`docs/informes/evidencia/legibilidad-heroe.md`. La «comprobación funcional» que citan las
entradas es `hermes/tests/hero-behaviour.mjs`, sobre el mismo sitio.

### El texto del hero y el menú pierden contraste sobre el objeto 3D

- **Síntoma:** en la primera medida del hero `three` (3 tamaños × 3 puntos del scroll), 3 de 9
  quedaron por debajo de 4,5:1. A 1024 × 768, el enlace «Capabilities» del menú: 4,16:1. A
  390 × 664, la línea «Design & engineering studio»: 3,79:1, y «01 — Craft»: 4,05:1.
- **Causa:** el objeto se dibujaba en el centro del escenario, detrás del texto y del menú, y el
  texto no tenía más fondo que la escena.
- **Arreglo:** un panel del color de la página detrás del texto (`.hero__beat::before` en
  `src/styles/sections.css`), el texto en una columna en pantallas anchas y el objeto encuadrado
  en el hueco que el texto deja libre, medido en la página (`objectRoom` en
  `src/hero/three-hero.js`).
- **Verificado:** con la escena real y el hero fijado, 14 tamaños × 5 puntos del scroll: 70
  medidas, ninguna por debajo; mínimos 5,71:1 en los textos, 5,34:1 en el aviso de scroll y 6:1
  en el menú. Con el lienzo pintado de blanco puro (el peor caso posible para un texto claro),
  14 tamaños × 3 puntos: 42 medidas, ninguna por debajo; mínimos 5,36:1 en los textos, 4,93:1
  en el aviso de scroll y 5,13:1 en el menú.
- **Ojo:** el panel y la banda del menú usan el color de fondo de la página. Con una paleta
  clara, con otros textos o con otra tipografía hay que volver a medir: no se ha probado.

### El final de un texto del hero queda cortado con el móvil en horizontal

- **Síntoma:** a 667 × 375 el primer texto iba del píxel 100 al 428 de un escenario de 375 px; a
  844 × 390 terminaba en el 449 de 390. Los botones quedaban fuera de la pantalla y, con el
  escenario fijado, no había forma de desplazarse hasta ellos.
- **Causa:** el hero fijado (`position: sticky`, una pantalla de alto) era el diseño base y se
  aplicaba a cualquier tamaño.
- **Arreglo:** el diseño base es contenido normal: los tres textos, uno tras otro. El hero
  fijado solo existe dentro de la consulta `LIVE_QUERY` de `src/hero/shared.js` (con scripts,
  sin movimiento reducido y con 36 rem de alto como mínimo), que `src/styles/sections.css`
  repite, y solo mientras `src/main.js` mide que cada texto cabe en el escenario; si alguno no
  cabe, pone `data-still` en el hero.
- **Verificado:** `hermes/tests/hero-behaviour.mjs` con el sitio compilado: a 390 × 664, hero
  fijado y un solo texto visible; al girar a 664 × 390, `data-still`, los tres textos visibles
  y sin scroll horizontal; al volver, fijado otra vez y el scroll cambia de texto. Lo mismo al
  bajar una ventana de 1440 × 900 a 500 px de alto y restaurarla. Las 15 comprobaciones del
  hero `three`, las 5 del `scrub` (con el dibujo de relleno y con fotogramas) y las 6 del
  `static` pasan con la consola limpia (sin contar el aviso `GPU stall due to ReadPixels` del
  dibujo por software, que tiene su entrada más arriba).

### Con movimiento reducido o sin JavaScript solo se lee el primer texto del hero

- **Síntoma:** con movimiento reducido (390 × 664 y 1280 × 800) solo era visible el primero de
  los tres textos. Sin JavaScript el hero medía 2560 px a 1280 × 800 (320vh) y 2125 px a
  390 × 664: un recorrido largo en el que ningún script cambia de texto.
- **Causa:** el CSS base ocultaba los textos inactivos y fijaba la altura del recorrido; el
  script que los iba activando no corre en esos modos.
- **Arreglo:** el mismo cambio de la entrada anterior: lo estático es la base y lo fijado, la
  excepción. Además, si el script principal no llega a cargar, un guardián en `index.html` pone
  `data-hero-still` en `<html>`.
- **Verificado:** la misma comprobación funcional: con movimiento reducido, sin JavaScript, con
  el script principal bloqueado, con el módulo 3D bloqueado y sin WebGL, los tres textos son
  visibles y nada queda fijado. Sin JavaScript a 390 × 664 el hero mide 1127 px.

### El objeto 3D queda bajo el menú cuando el texto no le deja sitio

- **Síntoma:** a 844 × 390, ya en diseño estático, el enlace «Capabilities» del menú medía
  3,97:1 (necesita 4,5).
- **Causa:** cuando el texto no dejaba hueco para el objeto, la escena lo dibujaba de todos
  modos: quedaba debajo del menú y detrás del texto.
- **Arreglo:** `objectRoom` (`src/hero/three-hero.js`) devuelve `null` cuando el lado corto del
  hueco no llega a `MIN_ROOM` (0,22 de la altura visible) o, con el texto debajo, cuando quedan
  menos de `MIN_PEEK` (0,12) por encima. Entonces el hero lleva `data-no-room`, el lienzo se
  desvanece y quedan los degradados del fondo (`src/styles/sections.css`). Antes de fijar el
  hero, `src/main.js` pregunta con `hasRoom()`: sin sitio para el objeto, diseño estático.
- **Verificado:** con la escena real, 8 pantallas pequeñas × 5 puntos del scroll: 40 medidas,
  ninguna por debajo; a 844 × 390, «Capabilities» mide 6,08:1. En la comprobación funcional, al
  girar el móvil a 664 × 390 el hero lleva `data-no-room` y el lienzo queda con opacidad 0.

### Una mota de polvo o un fotograma claro detrás de un enlace del menú

- **Síntoma:** con la escena real a 1920 × 1080, el enlace «FAQ» midió 4,1:1 en una pasada: al
  ampliar la captura había una partícula de polvo justo detrás de la «Q». Y con el hero `scrub`
  y fotogramas blancos (peor caso sintético), el enlace «Process» midió 1:1 a 1440 × 900,
  1024 × 768 y 834 × 1112.
- **Causa:** el menú no tiene fondo propio hasta que la página se desplaza. La banda oscura que
  lo protegía empezaba al 72 % y se desvanecía hasta cero poco más abajo: a la altura de los
  enlaces tenía más o menos la mitad de su fuerza.
- **Arreglo:** una sola banda para los tres tipos de hero, densa (92 % del color de fondo) en
  toda la altura del menú (`--nav-band` en `.hero__shade`, `src/styles/sections.css`).
- **Verificado:** con fotogramas blancos, 4 tamaños × 3 puntos en el hero fijado y otros 4 × 3
  en el estático: 24 medidas, ninguna por debajo; mínimo en el menú, 5,13:1. Con el lienzo en
  blanco puro en el hero `three`: las 42 medidas de la primera entrada.
- **Ojo:** una medida aislada que baja y no se repite en la segunda muestra puede ser una
  partícula. Se mira la captura (`--shots`) antes de tocar nada.

### Tras el primer scroll, el fondo del menú deja pasar lo que tiene debajo

- **Síntoma:** con el lienzo en blanco puro y movimiento reducido, el enlace «FAQ» midió 3,27:1
  a 1440 × 900 y «Process» 3,16:1 a 834 × 1112, a mitad del recorrido del hero.
- **Causa:** en el diseño estático el escenario se desplaza por debajo del menú fijo, y el fondo
  del menú tras el scroll (`.nav.is-stuck`) era el color de la página al 78 % con desenfoque.
- **Arreglo:** el fondo pasa al 92 % (`.nav.is-stuck` en `src/styles/sections.css`).
- **Verificado:** el mismo peor caso después del cambio: con movimiento reducido, 7 tamaños × 5
  puntos, 35 medidas y ninguna por debajo (mínimo en el menú, 5,13:1); en pantallas pequeñas, 8
  tamaños × 5 puntos, 40 medidas y ninguna por debajo (mínimo en el menú, 5,32:1).
- **Ojo:** es un peor caso sintético (blanco puro bajo el menú). Con la escena de ejemplo, que
  es oscura, este fallo no se observó.

## Plantilla

```markdown
### Título: el síntoma, con las palabras que alguien buscaría

- **Síntoma:** lo que se ve, con el mensaje literal.
- **Causa:** lo que se comprobó que lo provoca.
- **Arreglo:** el cambio, con el archivo.
- **Verificado:** el comando ejecutado y su resultado.
- **Ojo:** (opcional) el límite del arreglo o lo que no hay que hacer.
```
