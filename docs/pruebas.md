# Pruebas

Procedimientos para probar un sitio y el propio entorno. Reglas resumidas en las skills
`pruebas-web` y `control-calidad`; aquí está el detalle de qué existe y cómo se usa.

## 1. De un vistazo

| Qué | Comando | Dónde |
|---|---|---|
| Control de calidad completo | `npm run gate` | raíz |
| Lo mismo con Lighthouse | `npm run gate:full` (`gate:ci` sin GPU) | raíz |
| Otro sitio | `npm run gate -- apps/<sitio>` | raíz |
| Unitarias | `npm run test:unit` | app |
| Navegador | `npm run build && npm run test:e2e` | app |
| Una sola prueba | `npm run test:e2e -- -g "texto del título"` | app |
| Capturas por capítulo | `npm run capture` | app |
| Contraste del texto sobre la escena | `npm run build && npm run legibility` | app |
| Lighthouse | `npm run lighthouse` (`SOFTWARE_GL=1` sin GPU) | app |
| Entorno de Claude Code | `npm run env:check` | raíz |
| Referencias de terceros | `npm run skills:verify` | raíz |
| Servidores MCP | `npm run mcp:test -- --deep` | raíz |
| Plugin de Hermes | `python3 -m pytest hermes/tests` | raíz |

Tiempos medidos en el contenedor de la nube (4 CPU, sin GPU): unitarias 1 s, build 5 s, pruebas
de navegador 3 min 55 s y control de calidad con Lighthouse unos 5 min.

## 2. Control de calidad (`scripts/quality-gate.sh`)

Ejecuta todos los pasos aunque alguno falle y termina con código 0 solo si todos pasan.

| Paso | Comando en la app | Registro |
|---|---|---|
| Tipos | `npm run typecheck` (`next typegen && tsc --noEmit`) | `test-results/gate-tipos-(tsc).log` |
| Lint | `npm run lint` | `test-results/gate-lint-(eslint).log` |
| Unitarias | `npm run test:unit` | `test-results/gate-pruebas-unitarias.log` |
| Build | `npm run build` | `test-results/gate-compilación-de-producción.log` |
| Navegador | `npm run test:e2e` | `test-results/gate-pruebas-de-navegador.log` |
| Dependencias | `npm audit --omit=dev` | `test-results/gate-dependencias-(npm-audit).log` |
| Auditoría de lanzamiento | `audit_site.py out` (si hay Python 3) | `test-results/gate-auditoría-de-lanzamiento.log` |
| Lighthouse | `npm run lighthouse` (solo con `LIGHTHOUSE=1`) | `test-results/gate-lighthouse.log` |

Resumen en `<app>/test-results/quality-gate.md`. El script de auditoría es el mismo que usa el
plugin de Hermes: `hermes/web-studio/skills/website-launch-qa/scripts/audit_site.py`.

Los doce pasos del control de calidad incluyen tres que no hace la máquina: mirar las capturas,
recorrer la página con teclado y redactar los problemas pendientes (skill `control-calidad`).

## 3. Pruebas unitarias (Vitest)

`apps/demo/tests/unit/`, 64 pruebas sobre lógica pura de `src/lib` y sobre lo que el CSS y
TypeScript tienen que saber por igual:

| Archivo | Pruebas | Cubre |
|---|---|---|
| `math.test.ts` | 5 | `clamp`, `lerp`, `lerpVec3`, `smoothstep`, `damp`, `pulse` |
| `ring-geometry.test.ts` | 6 | `buildRing`: vértices, índices, normales y límites |
| `story.test.ts` | 30 | Capítulos, anclas, poses de los anillos y cámara; lo que el objeto ocupa en pantalla (`objectBounds`), el borde del texto entre capítulos (`copyTopAt`) y el encuadre (`stageFrame`): el objeto no entra en la columna de texto en ningún punto del recorrido |
| `small-stage.test.ts` | 23 | La lista de pantallas pequeñas es la misma en `theme.css` y en `SMALL_STAGE`; los cortes de proporción del CSS son los dos del encuadre; 8 tamaños que deben verse estáticos y 13 que deben conservar el escenario |

Regla: todo lo que decide qué se ve en la escena es una función pura y tiene prueba aquí. Al
comparar ángulos, usar `toBeCloseTo` o `Math.abs`: `-0` y `+0` no son iguales para `toEqual`.

Una prueba que recorre el scroll afirma sobre el peor caso de cada recorrido, no punto a punto:
con un `expect` por muestra salían cientos de miles de afirmaciones y la batería tardaba
segundos en vez de milisegundos.

## 4. Pruebas de navegador (Playwright)

`apps/demo/tests/e2e/`, 76 ejecuciones: 27 pruebas que se ejecutan en dos perfiles, `desktop`
(Desktop Chrome, 1440 × 900) y `mobile` (Pixel 7), y 22 de tamaños de pantalla que fijan su
propio tamaño y solo corren en `desktop`. Corren contra `out/` servido por
`scripts/serve-out.mjs` en el puerto 4173, con las cabeceras de producción. Un worker, sin
reintentos, 60 s por prueba.

| Archivo | Pruebas | Cubre |
|---|---|---|
| `story.spec.ts` | 8 | La escena dibuja geometría real y sus scripts se piden bajo demanda; capítulos y cámara siguen al scroll; el acabado cambia el material; raíl usable con teclado; el foco no cae en capítulos ocultos; el objeto 3D nunca queda debajo del texto; el póster está donde aparece la escena; el render se detiene fuera de pantalla |
| `viewports.spec.ts` | 22 | Otros tamaños de pantalla (tabla siguiente). Solo en `desktop` |
| `page.spec.ts` | 7 | Metadatos y estructura; enlaces internos; enlace de salto; aparición de secciones sin desbordamiento horizontal; página 404 y vuelta a una portada que funciona; cabeceras y CSP; `robots.txt` y `sitemap.xml` |
| `fallbacks.spec.ts` | 7 | Movimiento reducido; sin WebGL; ahorro de datos; sin JavaScript; y los tres casos en que la aplicación no arranca (tabla siguiente) |
| `a11y.spec.ts` | 4 | axe (WCAG 2.2 A y AA) en modo scroll, resto de la página y modo estático; tamaño de lo que se pulsa (44 px los controles, 24 px los enlaces de texto) |
| `vitals.spec.ts` | 1 | LCP < 2500 ms, CLS < 0,1 y bucle de render vivo |

Qué afirma cada grupo de `viewports.spec.ts`:

| Grupo | Tamaños | Qué se afirma |
|---|---|---|
| «el objeto 3D no queda debajo del texto» | 1024 × 768, 1180 × 820, 1280 × 1024, 900 × 1000, 820 × 1180, 390 × 664, 360 × 640 | En seis puntos del scroll, el rectángulo que publica la escena no toca el texto del capítulo en pantalla; sin desbordamiento horizontal |
| «cada capítulo cabe en el escenario» | 800 × 416, 1024 × 416, 1920 × 416, 800 × 544, 360 × 544, 540 × 544, 320 × 616, 320 × 737 | Modo scroll, y ningún capítulo empieza bajo la cabecera ni termina fuera del escenario. Son los tamaños más pequeños que conservan el escenario, a cada lado de `SMALL_STAGE` |
| «historia estática y completa» | 667 × 375, 844 × 390, 683 × 325, 799 × 600, 320 × 454, 360 × 540 | Modo estático, los cuatro capítulos legibles, el título empieza en la primera pantalla, la escena no se descarga y el scroll no mueve la historia |
| «girar el móvil» | 390 × 664 → 664 × 390 → 390 × 664 | Del escenario a la historia estática y de vuelta, con una escena nueva que responde al scroll |

Los tamaños salen de medir (ADR-0012 y ADR-0013). Con otro texto u otra tipografía, la prueba
«cada capítulo cabe en el escenario» falla: hay que volver a medir y mover `SMALL_STAGE` y la
variante `still` a la vez.

Qué afirma cada prueba de `fallbacks.spec.ts`:

| Caso | Cómo se provoca | Qué se afirma |
|---|---|---|
| Movimiento reducido | `reducedMotion: 'reduce'` | Historia estática, nada ligado al scroll, la escena no se descarga |
| Sin WebGL | `getContext` devuelve `null` | Póster y contenido completo, nada ligado al scroll, la escena no se descarga |
| Ahorro de datos | `navigator.connection.saveData` | Lo mismo |
| Sin JavaScript | Contexto con `javaScriptEnabled: false` | Los cuatro capítulos, uno tras otro, y las secciones se leen |
| Un script propio no carga | `route.abort()` sobre los chunks | `<html>` pierde `data-js` enseguida y la historia se ve completa |
| Los scripts cargan y no se ejecuta nada | Chunks sustituidos por archivos vacíos, reloj simulado | Con `data-js="loading"` los capítulos siguen ocultos; 3 s después de `load`, modo estático |
| Los scripts tardan más de 10 s | Peticiones retenidas, reloj simulado | Modo estático a los 10 s, y sigue en él cuando por fin llegan |

«La escena no se descarga» se comprueba con `onDemandScripts`: ningún script fuera de los que
nombra el HTML. La primera prueba de `story.spec.ts` afirma lo contrario en modo scroll, para que
esa comprobación no pueda pasar por no ver nada.

**Consola limpia en todas.** Las pruebas importan `test` y `expect` de `tests/e2e/fixtures.ts`.
Su fixture `page` vigila la página de cada prueba y, al terminar, la hace fallar si hubo un error
o aviso de consola, una excepción, una petición fallida o una respuesta ≥ 400. Tres pruebas
provocan algo a propósito y lo afirman de forma exacta antes de retirarlo:

- **404:** una respuesta 404 y la línea de consola que el navegador escribe por ella.
- **Sin JavaScript:** Chromium empieza a descargar el `<link rel="preload" as="script">` y lo
  rechaza con el motivo «csp». No es la política del sitio: ese mismo archivo carga en todas las
  demás pruebas. Esa página la crea la prueba a mano, así que también la vigila a mano.
- **Un script propio no carga:** las peticiones que la prueba aborta (`net::ERR_FAILED`, todas
  de `/_next/static/chunks/`) y la línea de consola que el navegador escribe por ellas.

| Archivo | Función | Qué hace |
|---|---|---|
| `fixtures.ts` | `test`, `expect` | Los de Playwright con la vigilancia de consola incorporada |
| `fixtures.ts` | `problemsOf(page)` | Lo recogido hasta ahora en la página de la prueba |
| `helpers.ts` | `watchForProblems(page)` | Recoge errores y avisos de consola, excepciones, peticiones fallidas y respuestas ≥ 400. Solo para páginas creadas a mano |
| `helpers.ts` | `expectNoProblems(problems)` | Falla si se recogió algo |
| `helpers.ts` | `waitForScene(page)` | Espera a que la escena esté lista y haya dibujado |
| `helpers.ts` | `scrollStoryTo(page, progreso)` | Lleva el scroll a un punto de la historia entre 0 y 1 |
| `helpers.ts` | `isAppChunk(url)` | Si una URL es un chunk propio (`/_next/static/chunks/*.js`); para `page.route` |
| `helpers.ts` | `watchScripts(page)` | Anota cada script que pide la página. Antes de `page.goto` |
| `helpers.ts` | `onDemandScripts(page, pedidos)` | De esos, los que el HTML no nombra: lo cargado bajo demanda |
| `helpers.ts` | `horizontalOverflow(page)` | Píxeles de desbordamiento horizontal del documento |
| `helpers.ts` | `settleStoryAt(page, progreso)` | Lleva el scroll a un punto y espera a que la escena lo haya alcanzado y el encuadre se haya asentado |
| `helpers.ts` | `copyClearance(page, WIDE_ASPECT)` | Distancia, en píxeles, entre el rectángulo del objeto y el texto del capítulo en pantalla; negativa si se pisan |
| `helpers.ts` | `chapterFit(page)` | Modo del héroe, alto del escenario y de la cabecera, y de dónde a dónde llegan los capítulos |
| `helpers.ts` | `expectStillStory(page)` | Los cuatro capítulos visibles como contenido normal, con sus títulos (`TITLES`) |
| `helpers.ts` | `expectStoryIgnoresScroll(page)` | Recorre la historia y afirma que ningún capítulo cambia: no queda nada ligado al scroll |
| `helpers.ts` | `expectNoSceneDownload(page, pedidos)` | La página no pidió ningún script fuera de los que nombra su HTML |

### WebGL sin pantalla

`playwright.config.ts` lanza Chromium con `--use-gl=angle --use-angle=swiftshader
--enable-unsafe-swiftshader --ignore-gpu-blocklist`. Esas opciones piden el rasterizador por
software también en una máquina con GPU: las pruebas de navegador comprueban comportamiento, no
rendimiento, y así dan lo mismo en cualquier equipo. No se han ejecutado en un equipo con GPU.
Con ese rasterizador el driver escribe «GPU stall due to ReadPixels»: es el único mensaje de
consola que se ignora, y el filtro no se amplía.

### Contraste del texto sobre la escena (`npm run legibility`)

axe no puede calcular el contraste de un texto que está encima de un `<canvas>`: lo deja en
«revisión manual». `scripts/legibility.mjs` lo mide sobre los píxeles: en cada tamaño de pantalla
y punto del scroll localiza cada línea de texto del capítulo, del aviso de scroll y de la
cabecera, hace transparente el texto, fotografía la página y compara el color del texto con el
peor trozo de 6 px del fondo que tiene detrás. Dos fotografías por punto, porque el objeto gira.

```bash
npm run build && npm run legibility
```

| Opción | Para qué |
|---|---|
| `--sizes 1024x768,390x664` | Tamaños de pantalla (por defecto, diez) |
| `--stops 0,0.37,1` | Puntos del scroll entre 0 y 1 (por defecto, nueve) |
| `--poster` | Retiene el código 3D: mide el póster que se ve mientras la escena no ha llegado |
| `--shots` | Guarda una captura de cada medida |
| `--out carpeta` | Dónde escribe el informe (por defecto, `test-results/legibility/report.json`) |

Termina con código 1 si una línea queda por debajo de su razón WCAG 1.4.3 (4,5:1; 3:1 para texto
grande) o no se pudo medir. Los tamaños en modo estático se omiten y se listan: ahí el texto
está sobre el fondo liso de la página, que axe sí comprueba.

Una medida baja que no se repite al volver a lanzar puede ser una partícula que pasó por detrás
de una letra: con `--shots` se ve en la captura. Ocurrió en la plantilla de Hermes
(`docs/errores-conocidos.md`, «Una mota de polvo…»). En la demo no se ha observado; lo que
podría pasar con sus destellos está estimado en la evidencia, apartado 2.4.

No forma parte del control de calidad: lee píxeles, y las pruebas automáticas comprueban estado
(`.claude/rules/pruebas.md`). Se lanza a mano después de tocar el encuadre, el velo, los colores
o el texto del héroe. Última medida y comparación con el estado anterior:
`docs/informes/evidencia/legibilidad-heroe.md`.

## 5. Escribir una prueba nueva

1. **¿Es lógica?** Función pura en `src/lib` y prueba en `tests/unit/`.
2. **¿Es comportamiento en el navegador?** En el `.spec.ts` del área, con este esqueleto:

```ts
import { expect, test } from './fixtures';
import { scrollStoryTo, waitForScene } from './helpers';

test('qué debe ocurrir', async ({ page }) => {
  await page.goto('/');
  await waitForScene(page);
  await scrollStoryTo(page, 0.5);
  // comprobar estado (window.__orbe, atributos, roles), no píxeles
});
```

   La consola limpia la comprueba el fixture al terminar; no hay que escribirla.
3. Para saber que algo ha ocurrido, esperar a su estado (`waitForScene`, `toHaveAttribute`,
   `toHaveCSS`), no a un tiempo. Las pruebas usan `waitForTimeout` en once puntos y los once son
   de uno de estos tres tipos, los únicos admitidos:
   - **Ventana de medida:** fotogramas dibujados en un intervalo, FPS, CLS al recorrer la página.
   - **Demostrar que algo no ocurre:** la escena no se descarga ni arranca, el render se detiene
     fuera de pantalla, el capítulo no cambia en modo estático. No hay estado al que esperar.
   - **Dejar asentarse una transición antes de pasar axe:** el fundido de capítulos y las
     opacidades ligadas al scroll, para medir el contraste final y no uno intermedio.
   Los plazos del guardián de arranque (3 s y 10 s) no se esperan: se adelanta el reloj con
   `page.clock.install()` y `page.clock.fastForward()`.
4. Una prueba que afirma una ausencia («no se descarga», «no lleva el atributo») necesita su
   control positivo: otra afirmación que demuestre que la medida ve lo que busca cuando sí está.
   Sin él, pasaría igual con la medida rota.
5. Si es un modo de degradación nuevo, añadirlo a `fallbacks.spec.ts` y a la tabla de la skill.
6. Ejecutarla sola con `-g` y después el control de calidad completo.

## 6. Cuando una prueba falla

1. Leer el registro entero del paso (`test-results/gate-*.log`).
2. Reproducirla sola: `npm run test:e2e -- -g "título" --project=desktop`.
3. Si hace falta ver qué pasó: `npx playwright test -g "título" --trace on` y abrir la traza
   con `npx playwright show-trace`.
4. Mirar la página de verdad: `npm run preview` y los servidores MCP `playwright` o
   `chrome-devtools`.
5. Causa, no síntoma (skill `depuracion-web3d`). Si puede repetirse, anotarla en
   `docs/errores-conocidos.md`.
6. Repetir el control de calidad completo.

Un fallo intermitente es un defecto: una espera mal planteada o un estado compartido. Reintentar
hasta que pase no lo arregla.

## 7. Comprobaciones manuales

| Qué | Cómo |
|---|---|
| Composición | `npm run capture` y abrir `test-results/shots/` (escritorio y móvil, por capítulo) |
| Teclado | Tabulador por toda la página: orden lógico, foco visible, nada inalcanzable |
| Zoom | 200 % sin pérdida de contenido ni scroll horizontal (el héroe pasa a modo estático) |
| Giro | Móvil en vertical → horizontal → vertical: historia completa en horizontal y escena de vuelta |
| Contraste sobre la escena | `npm run legibility` tras tocar encuadre, velo, colores o texto del héroe |
| Movimiento reducido | Activarlo en el sistema y recargar |
| Dispositivo real | Móvil y escritorio con GPU; recorrer el hero entero |

## 8. Rendimiento

`npm run lighthouse` hace tres pasadas (móvil, escritorio y un control móvil sin WebGL), reintenta
una vez cada una y falla si alguna no termina. Resultados en
`test-results/lighthouse/summary.json`.

`lighthouse`, `capture` y `make-og` arrancan su propio servidor con `scripts/preview-server.mjs`,
que espera a que responda y falla con un mensaje claro si `out/` no existe. `capture` y `make-og`
usan siempre el rasterizador por software; `lighthouse`, solo con `SOFTWARE_GL=1`.

En máquinas sin GPU, la puntuación, el tiempo de bloqueo y los FPS **no representan** a un
dispositivo real: cada fotograma se dibuja con la CPU. La pasada sin WebGL sirve de control. Las
cifras válidas se obtienen en un equipo con GPU, sin `SOFTWARE_GL`.

## 9. Pruebas del entorno

| Comando | Comprueba |
|---|---|
| `npm run env:check` | Frontmatter de agentes, skills y reglas; skills y agentes citados; rutas citadas; `.mcp.json`; permisos; referencias |
| `npm run skills:verify` | SHA-256 de cada archivo de `.claude/references/` contra `skills.lock.json` |
| `npm run mcp:test` | `initialize` y `tools/list` de cada servidor de `.mcp.json` |
| `npm run mcp:test -- --deep` | Además, los dos navegadores cargan la demo y leen la escena |
| `claude plugin validate .claude --strict` | Validador oficial de Claude Code sobre agentes y skills |

`env:check` es más estricto que el validador oficial: en una prueba con archivos defectuosos, este
solo detectó la falta de `description`, y dio por bueno un agente con el nombre cambiado y un color
que no existe.

**Carga real en Claude Code.** Lo anterior comprueba archivos. Que Claude Code los carga se vio
abriendo una sesión no interactiva en la raíz y leyendo su evento inicial:

```bash
claude -p "ok" --output-format stream-json --verbose
```

Resultado guardado en `docs/informes/evidencia/claude-code-carga.json`: 10 de 10 agentes, 20 de 20
skills (también como comandos `/nombre`), los tres servidores MCP conectados y la herramienta
denegada fuera de la lista. Esta prueba **hace una llamada al modelo**: consume uso del plan. No
forma parte del control de calidad; se repite solo al cambiar agentes, skills o `.mcp.json`.

## 10. Lo que no se ha probado

- Firefox y WebKit/Safari: solo hay Chromium en el contenedor.
- GPU real: FPS, memoria de vídeo y comportamiento térmico en móviles.
- INP: necesita interacciones reales.
- Lectores de pantalla: axe y el árbol de accesibilidad no sustituyen a VoiceOver o NVDA.
- Integración continua: la plantilla `docs/plantillas/ci-quality.yml` no se ha ejecutado nunca.
