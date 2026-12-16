# Biblioteca de componentes

Catálogo de las piezas reutilizables de la implementación de referencia: componentes, librería,
estilos, scripts y ayudas de prueba. Sale de leer el código de `apps/demo`; las rutas parten de ahí.

Claves: **S** = sin `'use client'` (servidor); **C** = con él. `@/` es `src/`. Las interfaces van
sin el `readonly` de sus campos (no lo llevan las de props, `SceneStats` ni `Problems`).

## 1. Sitio: `src/components/site/`

- **`Header`** (S, `Header.tsx`): `export function Header()`. Cabecera fija: marca (`Mark`,
  `site.name`), menú (desde `md`) y botón a `#encargo`. Exporta `NAV_LINKS` (`as const`): tres
  `{ href, label }` a `#manifiesto`, `#ficha` y `#proceso`. Usa `data-site-header` (para
  `MotionRoot`), `.site-header`, `.nav-link` y `.button`. Al reutilizar: `NAV_LINKS` y el botón.
- **`Footer`** (S, `Footer.tsx`): `export function Footer()`. Marca, aviso de marca ficticia,
  `NAV_LINKS` más «Encargo» y lista «Hecho con». Al reutilizar: cambia el aviso y la lista.
- **`Mark`** (S, `Mark.tsx`): `export function Mark({ className }: { className?: string })`. Glifo
  SVG en `currentColor`. Al reutilizar: redibújalo aquí y en `src/app/icon.svg`, que lo repite.
- **`BootMark`** (C, `BootMark.tsx`): `export function BootMark()`; devuelve `null` y `layout.tsx`
  lo monta una vez. En un `useLayoutEffect` llama a `appStarted()` y, si la aplicación llegó a
  tiempo, deja `<html data-js="ready">`. Al reutilizar: no se toca (ADR-0011).

## 2. Secciones de contenido: `src/components/sections/`

Son S, sin props, una por archivo homónimo: `export function Manifesto()`, `Specs()`, `Process()` y
`Commission()`. Abren con `<section id="…" aria-labelledby="…-titulo" className="section">`.

- **`Manifesto`** (`#manifiesto`): `STATEMENT` partida en `<span data-word>` bajo `<p data-words>`
  (copia animada con `aria-hidden`, frase entera en `sr-only`); además `data-reveal`.
- **`Specs`** (`#ficha`): `SPECS: readonly Spec[]` (`{ prefix?, value, unit, label, detail }`) y el
  SVG interno `Blueprint()` (`.blueprint`, `pathLength="1"`, `data-draw`). Tarjetas `.card` con
  `data-spotlight` y `data-reveal`; cifras `.stat` (`aria-hidden`) con `data-count`, y el dato
  en texto `sr-only`, dentro del `h3` o tras él.
- **`Process`** (`#proceso`): `STEPS` (`as const`, `{ title, body }`), línea `data-grow-x` con
  `origin-left` y un `<li data-reveal>` por paso.
- **`Commission`** (`#encargo`): `.commission` con `data-spotlight` y `data-reveal`, `mailto:` a
  `site.email` (asunto con `site.product`) y enlace a `#historia`.

Al reutilizarlas: copia el archivo y edita constantes y textos. Los `id` se repiten en `Header`,
`Footer`, `StoryHero`, `Commission`, `scripts/capture.mjs` y `tests/e2e/`: cámbialos a la vez.

## 3. Historia 3D: `src/components/story/`

- **`StoryHero`** (C, `StoryHero.tsx`): `export function StoryHero()`. Sección `#historia` con un
  `<article>` por entrada de `CHAPTERS` (`h1` el primero), selector de `FINISHES`, raíl y aviso.
  Calcula `still = reducedMotion || smallStage || !capable || failed` y escribe `data-story`,
  `data-mode`, `data-ready`, `data-active-chapter` y `--finish`. Mide con un `ResizeObserver`
  el sitio que deja el texto (columna, borde superior de cada capítulo, cabecera, carril) y lo
  escribe en `storyProgress.room`. Carga la escena con `dynamic(() =>
  import('./StoryCanvas'), { ssr: false })` dentro de `CanvasBoundary` (captura errores del árbol
  3D). Necesita `story.css`, `Poster` y `src/lib` salvo `math`, `ring-geometry` y `webgl`. Al
  reutilizar: el contenido va en `story.ts` y `finishes.ts`; aquí solo quedan textos sueltos.
- **`StoryCanvas`** (C, `StoryCanvas.tsx`): `export default function StoryCanvas({ running, onReady,
  onGone, onLost }: StoryCanvasProps)`; `running: boolean` (solo dibuja si es `true`),
  `onReady: () => void`, `onGone: () => void` (el canvas se desmonta: lo anunciado por `onReady`
  deja de valer) y `onLost: () => void` (contexto WebGL perdido mientras está montado; la pérdida
  que provoca el propio desmontaje se ignora). `<Canvas>` de R3F (`.story-canvas`, sin eventos de
  puntero) con DPR adaptativo y shaders precompilados; publica `sceneStats` en `window.__orbe`.
  Al reutilizar: `MAX_DPR`, la cámara y `<Orrery />`.
- **`Orrery`** (C, `Orrery.tsx`): `export const Orrery = memo(function Orrery({ onReady }:
  OrreryProps) { … })`; `onReady: () => void` al tercer fotograma. Anillos (`buildRing`), núcleo,
  halo, luz y `Sparkles`; `useFrame` lee `storyProgress` y aplica `ringPose`, `cameraAt`,
  `stageFrame` (escala del grupo y `camera.setViewOffset`) y `coreGlow`, y deja en `sceneStats`
  la caja del objeto. Va dentro de `<Canvas>`. Al reutilizar: cambia mallas, no el bucle.
- **`StudioEnvironment`** (C, `StudioEnvironment.tsx`): `export function StudioEnvironment()`.
  Entorno sin HDR: dibuja una vez `LIGHTS` y una cúpula en un `WebGLCubeRenderTarget`, adjunto con
  `attach="environment"`, y libera todo. Solo dentro de `<Canvas>`. Al reutilizar: ajusta `LIGHTS`.
- **`Poster`** (S, `Poster.tsx`; al importarlo `StoryHero`, corre también en cliente): `export
  function Poster({ className }: { className?: string })`. SVG (`RINGS`) visible hasta que la escena
  está lista y único visual del modo estático. Usa `var(--finish)` e `id` de degradado fijos
  (`orbe-halo`, `orbe-metal`): una instancia por página. Al reutilizar: redibuja `RINGS`.

## 4. Movimiento: `src/components/motion/MotionRoot.tsx`

**`MotionRoot`** (C): `export function MotionRoot()`, sin props; devuelve `null` y `layout.tsx` lo
monta una vez. Activa Lenis, el estado de la cabecera y los patrones `data-reveal`, `data-count`,
`data-words`, `data-draw`, `data-grow-x` y `data-spotlight`, y lo rehace todo en cada ruta
(`usePathname()`). Necesita `@/lib/gsap`, `@/lib/scroll`, `lenis` y `next/navigation`. Detalle en
`docs/patrones-animacion.md`. Al reutilizar: no se toca.

## 5. Librería: `src/lib/`

- **`math.ts`** (con prueba en `tests/unit/`): `type Vec3 = readonly [number, number, number]`;
  `clamp(value: number, min = 0, max = 1): number`; `lerp(a: number, b: number, t: number): number`;
  `lerpVec3(a: Vec3, b: Vec3, t: number): Vec3`; `smoothstep(edge0: number, edge1: number, value:
  number): number`; `damp(current: number, target: number, lambda: number, dt: number): number`;
  `pulse(value: number, inStart: number, inEnd: number, outStart: number, outEnd: number): number`.
- **`story.ts`** (con prueba; la historia como datos y funciones puras de un progreso 0–1):
  `interface Chapter { id: string; range: readonly [number, number]; eyebrow: string; title: string;
  body: string }`; `CHAPTERS: readonly Chapter[]` (`orbita` `[0, 0.24]`, `eje` `[0.24, 0.5]`,
  `laton` `[0.5, 0.76]`, `encargo` `[0.76, 1]`); `RING_COUNT = 7`; `chapterAt(progress: number):
  number`; `chapterAnchor(index: number): number`; `alignAmount`, `stackAmount` y `coreGlow`, las
  tres `(progress: number): number`; `ringRadius(index: number, count = RING_COUNT): number`;
  `ringPose(index: number, progress: number, time: number, count = RING_COUNT): RingPose`;
  `interface RingPose { rotation: Vec3; lift: number; radius: number; spin: number }`;
  `cameraAt(progress: number): CameraShot`; `interface CameraShot { position: Vec3; target: Vec3 }`;
  `ringLift(index: number, progress: number, count = RING_COUNT): number`.
  Encuadre (ADR-0012): `WIDE_ASPECT = 1.15`; `TALL_ASPECT = 0.8`; `stageLayout(aspect: number):
  StageLayout`, el encuadre de partida de cada proporción; `interface StageLayout { mode: 'wide' |
  'stacked'; shiftX: number; shiftY: number; scale: number; fov: number; whole: number }`
  (`whole`: tamaño del objeto mientras se ve entero, en alturas de pantalla); `interface
  StageRoom { copyRight: number; railLeft: number; copyTops: readonly number[]; headerBottom:
  number }`, el sitio que deja el texto en fracciones del escenario, y `DEFAULT_ROOM`, que vale
  hasta la primera medida; `objectBounds(shot: CameraShot, progress: number, scale: number, fov:
  number): ObjectBounds` (`left`, `right`, `bottom`, `top`: hasta dónde llega el objeto en
  pantalla); `copyTopAt(progress: number, tops: readonly number[]): number`; `stageFrame(aspect:
  number, room: StageRoom, progress: number, shot: CameraShot): StageFrame`, el encuadre de un
  fotograma; `interface StageFrame { shiftX: number; shiftY: number; scale: number; fov: number;
  left: number; top: number; right: number; bottom: number }`.
  Pantallas pequeñas (ADR-0013): `SMALL_STAGE: string`, la consulta de medios de las pantallas
  donde el capítulo más alto no cabe en el escenario; la misma lista está en `theme.css`.
- **`ring-geometry.ts`** (con prueba; anillo plano biselado, sin WebGL): `RING_HALF_WIDTH =
  0.085`; `buildRing({ radius,
  halfWidth = RING_HALF_WIDTH, halfHeight = 0.022, chamfer = 0.008, segments = 128 }: RingOptions): RingMesh`;
  `interface RingMesh { positions: Float32Array; normals: Float32Array; indices: Uint16Array;
  triangleCount: number }`. Lanza `RangeError` por encima de 65535 vértices.
- **`progress-store.ts`** (estado compartido entre el DOM y la escena, fuera de React):
  `storyProgress = { target: 0, pointerX: 0, pointerY: 0, finish: 0, room: DEFAULT_ROOM }`
  (`room` lo escribe `StoryHero` al medir el texto); `interface SceneStats { frames: number;
  drawCalls: number; triangles: number; progress: number; finish: string; dpr: number; scale:
  number; left: number; top: number; right: number; bottom: number; ready: boolean }` (`scale` y
  la caja `left`…`bottom`, en fracciones del escenario, dicen dónde está el objeto sin mirar
  píxeles); `sceneStats: SceneStats`; global `Window.__orbe?: SceneStats`.
- **`finishes.ts`** (acabados del metal): `interface Finish { id: string; label: string; note:
  string; color: string; roughness: number }`; `FINISHES: readonly Finish[]`: `pulido` (`#e9b95f`,
  0.17), `envejecido` (`#94703f`, 0.44) y `niquel` (`#4a4c55`, 0.24).
- **`scroll.ts`**: `scrollRuntime: { lenis: Lenis | null }` (lo rellena `MotionRoot`); `scrollToY(y:
  number, options: { immediate?: boolean } = {}): void` (Lenis si está activo; si no, nativo).
- **`gsap.ts`** (C): `export { gsap, ScrollTrigger, useGSAP }`, ya registrados con `registerPlugin`.
- **`site.ts`**: `site` (`as const`): `name`, `product`, `title`, `description`, `url`
  (`process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:4173'`), `locale` y `email`.
- **`use-capabilities.ts`** (C): `usePrefersReducedMotion(): boolean`, `useSmallStage(): boolean`
  (la consulta `SMALL_STAGE`, en vivo) y `useCanRender3D(): boolean` (`appStarted()`, WebGL y
  `saveData` distinto de `true`); en servidor e hidratación dan `false`, `false` y `true`.
- **`boot.ts`** (guardián de arranque, ADR-0011): `BOOT_GUARD: string`, el script en línea que
  `layout.tsx` pone en `<head>` (marca `<html data-js="loading">`, define `window.__appStarted` y
  retira la marca si la aplicación no arranca); `appStarted(): boolean`, solo en navegador: si
  la aplicación arrancó antes de que el guardián se rindiera.
- **`webgl.ts`**: `isWebGLAvailable(): boolean` (prueba `webgl2` y `webgl` una sola vez).

Al reutilizar: `site.ts`, `story.ts` y `finishes.ts` se reescriben; el resto se copia tal cual.

## 6. Estilos: `src/app/`

- **Tokens (`theme.css`).** `@theme inline`: `--font-display` y `--font-sans`, sobre
  `--font-fraunces` y `--font-hanken`. `@theme static`: `--color-ink` `#0b0907`,
  `--color-ink-raised` `#15110d`, `--color-bone` `#f1e9da`, `--color-mute` `#ada494`,
  `--color-brass` `#dba94a`, `--color-brass-bright` `#f3d594`, `--color-ember` `#ff9d57`,
  `--color-line` `rgb(241 233 218 / 0.14)`; `--ease-expo` `cubic-bezier(0.16, 1, 0.3, 1)`;
  `--text-display`, `--text-title` y `--text-statement` (un `clamp()` cada uno, con
  `--text-*--line-height` 0.98, 1.05 y 1.13). Utilidades: `text-bone`, `bg-brass/70`…
- **Variante `still`** (`@custom-variant`, `theme.css`): con `prefers-reduced-motion: reduce`,
  en las pantallas de `SMALL_STAGE` (la lista se repite aquí a mano; una prueba unitaria exige
  que sea idéntica), bajo un `<html>` sin `data-js` o bajo `[data-mode='still']`. Solo la usa
  `story.css` (`@variant still`).
- **`globals.css`** importa `tailwindcss`, `theme.css` y `story.css`. `@layer base`: fondo,
  tipografía, foco, `scroll-padding-top: 5.5rem` y Lenis. `@layer components`: `.skip-link`;
  `.site-header` (`[data-scrolled='true']`, `[data-hidden='true']` y `:focus-within`); `.nav-link`;
  `.button` (44 px de alto mínimo) con `.button-solid`, `.button-outline` o `.button-quiet`;
  `.section`; `.eyebrow`;
  `.card` y `.commission` (`::before` con el brillo de `--mx` y `--my`); `.stat` y `.stat-affix`;
  `.blueprint` (`.blueprint [data-draw]` fija `stroke-dasharray: 1`).
- **`story.css`** (todo en `@layer components`): `.story` con `--finish`, `--orb-x`, `--orb-y` y
  `--orb-size` (dónde y con qué tamaño va el póster: sigue a la escena, y una prueba de navegador
  falla si se aleja); clases `.story-*` de pista, escenario (una fila, exactamente del alto de la
  pantalla), visual, fondo, póster, canvas, texto, capítulos, raíl y aviso (`@keyframes
  story-hint`); selector `.finish-*` (`--swatch`). Cada capítulo lleva su velo
  (`.story-chapter::before`): oscurece bajo su texto, aparece y desaparece con él, cubre todo el
  escenario y nunca llega a cero (`docs/errores-conocidos.md`). Sus cortes `min-aspect-ratio:
  4/5` y `23/20` equivalen a `TALL_ASPECT` y `WIDE_ASPECT`; una prueba unitaria no admite otros.

Al reutilizar: cambia los tokens y sus copias literales con transparencia (`rgb(219 169 74 / …)`,
`rgb(241 233 218 / …)`, `rgb(11 9 7 / …)`) en los dos CSS, `--finish: #e9b95f` en `.story` y
`themeColor` en `layout.tsx`. `--color-ink-raised` y `--color-ember` no se usan en `src`.

## 7. App: `src/app/`

- `layout.tsx` (S): `export default function RootLayout({ children }: LayoutProps<'/'>)`.
  `<html lang="es" suppressHydrationWarning>` con las variables de fuente; en `<head>`, el script
  `BOOT_GUARD`; en `<body>`, `.skip-link` a `#contenido`, `<BootMark />`, `{children}` y
  `<MotionRoot />`. Exporta `metadata` (sale de `site`) y `viewport` (`themeColor: '#0b0907'`).
- `page.tsx` (S): `export default function HomePage()`. `Header`, `<main id="contenido"
  tabIndex={-1}>` con `StoryHero`, `Manifesto`, `Specs`, `Process` y `Commission`, y `Footer`.
- `not-found.tsx` (S): `export default function NotFound()`; 404, `Link` a `/`, sin cabecera ni pie.
- `robots.ts` y `sitemap.ts`: `export const dynamic = 'force-static'` y URL sobre `site.url`.
- `fonts/`: `fraunces-latin-opsz-normal.woff2` y `hanken-grotesk-latin-wght-normal.woff2`
  (variables, subconjunto latino, SIL OFL 1.1; `README.md`), cargadas con `next/font/local`.
- `opengraph-image.png` (1200 × 630), `opengraph-image.alt.txt` e `icon.svg`: convención de archivos
  de Next; la imagen se regenera con `npm run og`.

Al reutilizar: edita `src/lib/site.ts`, define `NEXT_PUBLIC_SITE_URL` sin barra final (se le
concatena `/sitemap.xml`) y cambia `lang`, `themeColor`, el texto alternativo y la imagen.

## 8. Scripts: `scripts/*.mjs`

- `security-headers.mjs` (segundo paso de `npm run build`): escribe `out/_headers` con una CSP que
  admite cada script en línea por su hash SHA-256; `--format=nginx` y `--format=json` imprimen en
  vez de escribir. Exporta `inlineScriptHashes`, `securityHeaders`, `ASSET_CACHE` y `PAGE_CACHE`.
- `serve-out.mjs` (`npm run preview`): sirve `out/` en `127.0.0.1` con compresión, caché y esas
  cabeceras. Puerto: primer argumento, `PORT` o 4173. Sin `out/`, sale con código 1 y lo dice.
- `preview-server.mjs`: `startPreviewServer(port, { timeoutMs = 15_000 })` arranca el anterior,
  espera a que responda y falla si el proceso termina. Lo usan los tres siguientes.
- `capture.mjs` (`npm run capture`): capturas de cada capítulo (`STOPS`), cada sección y el modo
  estático, en escritorio y móvil. Argumento opcional: carpeta de salida (`test-results/shots`).
- `make-og.mjs` (`npm run og`): captura 1200 × 630 de la escena en `src/app/opengraph-image.png`.
- `lighthouse.mjs` (`npm run lighthouse`): `lighthouse@13.8.0` en `mobile`, `desktop` y
  `mobile-no-webgl`; informes en `test-results/lighthouse/`. `SOFTWARE_GL=1` fuerza WebGL por
  software; `CHROME_PATH` elige el navegador.

Los tres últimos sirven `out/` por su cuenta (puertos 4174, 4175 y 4176): antes, `npm run build`.

## 9. Ayudas de prueba: `tests/e2e/`

`fixtures.ts` exporta `test` y `expect`: los de Playwright, con un fixture `page` que llama a
`watchForProblems` y, al acabar cada prueba, a `expectNoProblems`. Las pruebas importan de ahí,
nunca de `@playwright/test`. También `problemsOf(page: Page): Problems`, para afirmar y retirar
lo que una prueba provoca a propósito. El resto está en `helpers.ts`:

- `watchForProblems(page: Page): Problems`: antes de `page.goto`; anota errores y avisos de consola,
  excepciones, peticiones fallidas y respuestas ≥ 400. `interface Problems { console: string[];
  pageErrors: string[]; failedRequests: string[]; badResponses: string[] }`. A mano, solo para
  páginas que la prueba crea por su cuenta.
- `expectNoProblems(problems: Problems): void`: exige las cuatro listas vacías.
- `isAppChunk(url: URL): boolean`: si es un chunk propio (`/_next/static/chunks/*.js`). Sirve de
  filtro a `page.route` para abortar, vaciar o retener los scripts de la aplicación.
- `watchScripts(page: Page): string[]`: antes de `page.goto`; anota cada script que se pide.
- `onDemandScripts(page: Page, requested: readonly string[]): Promise<string[]>`: de esos, los
  que el HTML no nombra. En la portada, la escena 3D y nada más.
- `waitForScene(page: Page): Promise<void>`: espera `data-ready="true"` y más de 5 fotogramas.
- `scrollStoryTo(page: Page, progress: number): Promise<void>`: lleva la pista a un progreso 0–1.
- `horizontalOverflow(page: Page): Promise<number>`: `scrollWidth - clientWidth` del documento.

## Cómo añadir un componente

1. Servidor por defecto; `'use client'` solo en la hoja con estado, efectos o APIs del navegador.
2. Estilos con las utilidades de los tokens de `theme.css` o una clase nueva en `@layer components`.
3. Movimiento con los atributos `data-*` de `MotionRoot`; un efecto nuevo es un patrón nuevo allí
   (`docs/patrones-animacion.md`), no un componente cliente por sección.
4. El HTML del servidor lleva el contenido completo y visible; lo animado que sea decorativo va con
   `aria-hidden` y su texto en `sr-only`, como en `Manifesto` y `Specs`.
5. Anota la pieza aquí: ruta, firma, S o C, qué necesita y qué cambiar al reutilizarla.
