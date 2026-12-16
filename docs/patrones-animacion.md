# Patrones de animación

Catálogo de los patrones de movimiento que existen hoy en la implementación de referencia, con
sus parámetros reales. Sale de leer el código de `apps/demo`; las rutas parten de esa carpeta.

## Base común

`MotionRoot` (`src/components/motion/MotionRoot.tsx`, cliente, devuelve `null`) se monta una vez
en `src/app/layout.tsx`; las secciones son de servidor y se apuntan con atributos `data-*`.
GSAP se importa de `@/lib/gsap`. Su `useGSAP` lleva `{ dependencies: [pathname],
revertOnUpdate: true }` (con `usePathname()`): se deshace y se rehace en cada ruta. Dentro crea
`gsap.matchMedia()` y llama a `media.add('(prefers-reduced-motion: no-preference)', () => { … })`:
ese callback registra el movimiento y devuelve su limpieza. Con `prefers-reduced-motion: reduce`
no se ejecuta (ni Lenis, ni tweens, ni estados ocultos) y `StoryHero` pasa a `data-mode="still"`.
Sin JavaScript no se ejecuta nada: el HTML del servidor ya trae el estado final de las secciones.

## Patrones de página (`MotionRoot.tsx`)

- **Scroll suave.** Lenis movido por el ticker de GSAP y enlazado con ScrollTrigger, un solo
  bucle: `new Lenis({ autoRaf: false, anchors: true, lerp: 0.11 })`,
  `lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(tick)` con
  `tick = (time: number) => lenis.raf(time * 1000)` y `gsap.ticker.lagSmoothing(0)`. La
  instancia queda en `scrollRuntime.lenis` (`src/lib/scroll.ts`). `globals.css` pone en `html`
  `scroll-padding-top: 5.5rem` (las anclas paran bajo la cabecera) y las reglas `html.lenis`.
- **Cabecera.** `<header className="site-header" data-site-header>`. `MotionRoot` solo escribe
  atributos; lo que se mueve es la transición CSS de `.site-header`. Fuera del `matchMedia`
  («Not motion»), `ScrollTrigger.create({ start: 0, end: 'max', onUpdate })` hace
  `header.dataset.scrolled = String(self.scroll() > 24)` (fondo y `backdrop-filter`). Dentro,
  otro igual hace `header.dataset.hidden = String(self.direction === 1 && self.scroll() >
  window.innerHeight * 0.6)` (`translate: 0 -100%`); `.site-header:focus-within` lo anula.
- **`data-reveal`.** Aparece y sube al entrar en pantalla: `<li key={step.title} data-reveal>`.
  Solo se ocultan los elementos que al montar quedan bajo el pliegue
  (`getBoundingClientRect().top > window.innerHeight * 0.92`), con `gsap.set(reveals,
  { opacity: 0, y: 28 })`. `ScrollTrigger.batch(reveals, { start: 'top 88%', once: true,
  onEnter })` lanza `gsap.to(batch, { opacity: 1, y: 0, duration: 1, ease: 'expo.out',
  stagger: 0.09, overwrite: true })`. Todo ello bajo `if (reveals.length > 0)`: con una lista
  vacía (la página 404) GSAP escribe un aviso en consola.
- **`data-count="62"`.** Cuenta de 0 al número: `<span data-count="7" style={{ minWidth:
  '1ch' }}>7</span>` dentro de `<p className="stat" aria-hidden="true">`, con el dato accesible
  en texto `sr-only` (en el `h3` o tras él). Pone `textContent = '0'` y anima: `gsap.to(counter,
  { value: end, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: element,
  start: 'top 90%', once: true }, onUpdate })`, que escribe `String(Math.round(counter.value))`.
- **`data-words` / `data-word`.** Ilumina una frase palabra a palabra con el scroll. En
  `Manifesto.tsx`, el `<p … data-words>` lleva la frase en `<span className="sr-only">` y, bajo
  `<span aria-hidden="true">`, un `<span data-word>{word}</span>` por palabra.
  `gsap.fromTo(block.querySelectorAll('[data-word]'), { opacity: 0.42 }, { opacity: 1,
  ease: 'none', stagger: 0.1, scrollTrigger: { trigger: block, start: 'top 82%',
  end: 'bottom 55%', scrub: 0.6 } })`.
- **`data-draw`.** Dibuja un trazo SVG: `<circle key={radius} cx="140" cy="132" r={radius}
  pathLength="1" data-draw />` y `.blueprint [data-draw] { stroke-dasharray: 1; }`.
  `gsap.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8,
  ease: 'power2.inOut', scrollTrigger: { trigger: path, start: 'top 85%', once: true } })`.
- **`data-grow-x`.** Una línea crece con el scroll: `<div className="mt-16 h-px w-full
  origin-left bg-brass/70" data-grow-x aria-hidden="true" />`. `gsap.fromTo(line,
  { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: line, start: 'top 85%',
  end: 'top 40%', scrub: 0.5 } })`.
- **`data-spotlight`.** Brillo que sigue al puntero: `<div className="commission"
  data-spotlight data-reveal>`. Un único `pointermove` pasivo en `document` busca
  `closest('[data-spotlight]')` y escribe `--mx` y `--my` en píxeles relativos al elemento. Las
  leen `.card::before` y `.commission::before`: `radial-gradient(24rem circle at
  var(--mx, 50%) var(--my, -30%), …)`, visible en `:hover` (`transition: opacity 0.5s ease`).
- **Refresco y limpieza.** `document.fonts.ready.then(() => { if (!cancelled)
  ScrollTrigger.refresh(); })` vuelve a medir al cargar las fuentes. La limpieza deshace lo que
  GSAP no gestiona: `cancelled = true`, quita el `pointermove`, `gsap.ticker.remove(tick)`,
  `gsap.ticker.lagSmoothing(500, 33)` (sus valores por defecto), `lenis.destroy()`,
  `scrollRuntime.lenis = null`, `delete header.dataset.hidden` y devuelve a cada contador su
  `dataset.count`. Tweens y triggers los revierte `gsap.matchMedia` (GSAP 3.15.1).

Sin animación (movimiento reducido o sin JavaScript) todo queda en su estado final: nada se
oculta, los contadores muestran el valor del HTML, palabras, trazos y líneas están completos,
el scroll es nativo y el brillo sale fijo en `50% -30%` al pasar el puntero. La cabecera conserva
`data-scrolled` con movimiento reducido (nunca `data-hidden`); sin JavaScript queda transparente.

Errores a evitar, deducidos del código y de sus comentarios:

- Ocultar con CSS lo que se anima: el estado inicial lo pone GSAP, y solo bajo el pliegue.
- `data-count` con decimales o separadores (escribe `String(Math.round(…))`), sin el valor
  final en el HTML o sin ancho reservado (`minWidth` en `ch`).
- `data-words` por debajo de `0.42`: el comentario lo fija en ≈ 3,5:1 sobre el fondo actual
  (WCAG AA pide 3:1 al texto grande); con otros colores hay que recalcular.
- `data-draw` sin `pathLength="1"` o fuera de `.blueprint`, que aporta el `stroke-dasharray`;
  `data-grow-x` sin `origin-left`; `data-spotlight` fuera de `.card` o `.commission`.
- Elementos añadidos tras el montaje: los selectores (y `[data-site-header]`) se resuelven una
  vez por ruta, al montar y al cambiar `pathname`.

## Historia: del scroll al progreso (`StoryHero.tsx`)

- **Scroll → progreso.** La pista `.story-track` (`height: 420svh`) contiene el escenario
  `.story-stage`, fijado por CSS (`position: sticky; height: 100svh`). Un
  `ScrollTrigger.create({ trigger: track.current, start: 'top top', end: 'bottom bottom',
  onUpdate })`, sin `pin` ni `scrub`, escribe `storyProgress.target = self.progress`.
  `storyProgress` (`src/lib/progress-store.ts`) es un objeto mutable, no estado de React. Con
  `still` (`reducedMotion || smallStage || !capable || failed`) el callback solo hace
  `storyProgress.target = 0`.
- **Capítulo activo.** En ese `onUpdate`, `chapterAt(self.progress)` (`src/lib/story.ts`) da el
  capítulo cuyo `range` contiene el progreso; `setActive(next)` solo se llama si cambia. El
  render lo refleja en `data-active-chapter`, `data-active` de cada `.story-chapter`,
  `aria-current="step"` del raíl y `data-visible` del aviso. El cruce es la transición CSS de
  `.story-chapter` a `[data-active='true']` (`opacity` y `translate`; retardo `0.14s`). El
  desenfoque (`filter`) va en los hijos del capítulo, no en el capítulo: este lleva además el
  velo, que es mayor que la pantalla, y desenfocar algo así es lento.
- **Sitio para el objeto.** Un `ResizeObserver` sobre el escenario y sobre cada capítulo mide el
  borde derecho de la columna de texto, el borde superior de cada capítulo (`offsetTop`, que no
  se mueve con la transición), el alto de la cabecera y la posición del carril, y lo escribe en
  `storyProgress.room` como fracciones del escenario. La escena encuadra con esa medida
  (`stageFrame`, más abajo). Solo en modo scroll.
- **Raíl de capítulos.** Cada `<button type="button" aria-current aria-label>` llama a
  `goToChapter(index, immediate = false)`: `scrollToY(top + chapterAnchor(index) * span,
  { immediate })` con `span = node.offsetHeight - window.innerHeight`. `scrollToY` hace
  `scrollRuntime.lenis.scrollTo(top, { immediate: options.immediate, duration: 1.4 })` si hay
  Lenis y `window.scrollTo({ top, behavior: 'auto' })` si no. `chapterAnchor` da 0, el punto
  medio de cada `range` intermedio y 1. Enfocar algo dentro de un capítulo no activo salta a él
  (`onFocusCapture` en su `<article>`, con `immediate`).
- **Arranque diferido.** `dynamic(() => import('./StoryCanvas'), { ssr: false })` solo se
  renderiza con `wanted && !still`: `requestIdleCallback(start, { timeout: 1500 })` o, si no
  existe, `setTimeout(start, 250)`. Tras tres fotogramas la escena llama a `onReady` y
  `data-ready="true"` funde el póster (`opacity 1.1s ease`) con el canvas (`opacity 1.4s
  ease`). Un error del árbol 3D (`CanvasBoundary`) o `webglcontextlost` llevan al modo estático.
  Si `still` cambia con la página abierta (móvil girado, movimiento reducido), el canvas se
  desmonta y llama a `onGone`, que devuelve `data-ready` a `false`: al volver, el póster cubre
  hasta que la escena nueva avisa. La pérdida de contexto que provoca ese desmontaje se ignora.
- **Pausa fuera de pantalla.** `new IntersectionObserver(([entry]) =>
  setOnScreen(entry.isIntersecting))` observa la pista; `onScreen` baja como `running`.
- **Selector de acabados.** Radios `name="acabado"`. `pickFinish(index)` hace
  `storyProgress.finish = index` y `setFinish(index)`, que pone `--finish` en la sección (lo
  pinta `Poster`, también en modo estático) y cambia la nota `aria-live="polite"`.
- **Paralaje de puntero.** Solo con `(pointer: fine)` y sin `still`: un `pointermove` pasivo
  escribe `storyProgress.pointerX` y `pointerY` en −1…1 y los pone a 0 al limpiar.

Errores a evitar: llevar el progreso a estado de React (el comentario del almacén habla de 60
renders por segundo); cambiar los `range` de `CHAPTERS` sin revisar las paradas de `tests/e2e/`;
quitar `revertOnUpdate: true` de `useGSAP(…, { dependencies: [still], revertOnUpdate: true })`:
sin él, `@gsap/react` 2.1.2 solo revierte al desmontar y el trigger del modo scroll sobrevive en
el estático (lo detecta `expectStoryIgnoresScroll` en `tests/e2e/fallbacks.spec.ts`).

## Escena: leer, amortiguar y aplicar (`Orrery.tsx`, `StoryCanvas.tsx`)

- **Lectura amortiguada.** En `useFrame`: `const dt = Math.min(delta, 0.1)` (una pestaña que
  vuelve no da saltos) y `s.progress = damp(s.progress, storyProgress.target, 5.5, dt)`;
  `damp(current, target, lambda, dt)` es `lerp(current, target, 1 - Math.exp(-lambda * dt))`.
  El puntero usa `lambda` 3 y mueve la cámara `s.pointerX * 0.32` y `s.pointerY * 0.18`; el
  acabado, `metal.color.lerp(FINISH_COLORS[finishIndex], 1 - Math.exp(-5 * dt))` y
  `damp(metal.roughness, finish.roughness, 5, dt)`. Todo vive en un `useRef`, sin `setState`.
- **Poses y cámara puras.** `ringPose(index, s.progress, s.time)`, `cameraAt(s.progress)` y
  `coreGlow(s.progress)` (`src/lib/story.ts`, con pruebas en `tests/unit/story.test.ts`) deciden
  qué se ve; el componente solo aplica (`tilt.rotation.set(…)`, `spin.rotation.y`,
  `camera.position.set(…)`, `camera.lookAt(…)`).
- **Encuadre en el hueco del texto** (ADR-0012). Cada fotograma: `stageFrame(size.width /
  size.height, storyProgress.room, s.progress, shot)`, donde `shot` es el plano de `cameraAt`
  más el paralaje del puntero. Devuelve la escala del objeto (`rig.scale.setScalar`), el
  desplazamiento de la imagen (`camera.setViewOffset(W, H, -shiftX * W, shiftY * H, W, H)`: mueve
  el encuadre sin deformar la perspectiva) y la caja del objeto, que va a `sceneStats`. Dos
  reglas, iguales en los dos ejes: mientras el objeto se ve entero tiene que caber entre el
  texto y el borde contrario, así que se dibuja más pequeño si el hueco es pequeño; cuando la
  cámara se acerca y ya no cabe, la imagen se aparta del texto y el objeto sale por el otro
  lado. En formato apilado el hueco depende del capítulo en pantalla (`copyTopAt`): se estrecha
  antes de que llegue un capítulo más alto y se ensancha después de que se vaya. `camera.fov` y
  `setViewOffset` solo se tocan cuando cambian.
- **Calidad adaptativa.** DPR inicial `Math.min(window.devicePixelRatio || 1, 1.5)`.
  `<PerformanceMonitor flipflops={3}>` lo sube a `Math.min(window.devicePixelRatio || 1,
  MAX_DPR)` con `MAX_DPR = 2` (`onIncline`) o lo baja a `1` (`onDecline`, `onFallback`).
- **Bucle de render.** `frameloop={running && compiled ? 'always' : 'never'}`: solo con la
  historia en pantalla y los shaders compilados, para que el primer fotograma no sea una tarea
  larga (`gl.compileAsync(scene, camera)` si existe `KHR_parallel_shader_compile`; si no,
  `gl.compile(scene, camera)`; comprobarlo antes evita un aviso de three.js en consola).

## CSS: modo estático y transiciones

La variante `still` de `theme.css` se aplica con `@media (prefers-reduced-motion: reduce)`, en
las pantallas demasiado pequeñas para el escenario (la lista `SMALL_STAGE`, ADR-0013), bajo un
`<html>` sin `data-js` o bajo `[data-mode='still']` (sin WebGL, `Save-Data` o fallo en
ejecución). En `story.css`, dentro de `@variant still { … }`: `.story-track` pasa a
`height: auto`; `.story-stage` deja de ser `sticky` (dos columnas desde `64rem`, y también en
pantallas apaisadas desde `36rem`, para que el título esté en la primera pantalla);
`.story-visual` no pasa de media pantalla de alto; `.story-chapter` queda en `opacity: 1;
translate: none; transition: none` y sus hijos en `filter: none`; `.story-rail`, `.story-hint` y
el velo `.story-chapter::before` usan `display: none` (la variante va en el elemento, no en el
pseudo-elemento).

**El velo.** Cada `.story-chapter` lleva en `::before` un degradado oscuro que empieza donde
empieza su texto (3rem por encima en formato apilado; hasta 6vw a la derecha de la columna en
formato ancho) y aparece y desaparece con el capítulo. Es la red de seguridad de la lectura, no
la composición: de que el objeto no esté debajo del texto se ocupa `stageFrame`. Cubre todo el
escenario y fuera de la rampa se queda en 2/255: un velo que terminaba dentro del escenario
dibujaba una línea recta sobre el fondo plano (`docs/errores-conocidos.md`).

El servidor emite `data-mode="scroll"` y solo el primer capítulo con `data-active="true"`. El CSS
del escenario solo rige mientras `<html>` lleva `data-js`: lo pone el guardián de arranque
(`src/lib/boot.ts`, ADR-0011) antes del primer pintado y lo retira si la aplicación no arranca.
Sin JavaScript, o sin aplicación, los capítulos se leen apilados. Los radios siguen marcándose,
pero `--finish` y la nota no cambian. Los cortes `min-aspect-ratio: 4/5` y `23/20` repiten
`TALL_ASPECT` y `WIDE_ASPECT` de `src/lib/story.ts`.

## Tiempos y curvas en uso

`--ease-expo` es `cubic-bezier(0.16, 1, 0.3, 1)` (`theme.css`); «—» significa sin curva declarada.

| Dónde | Qué cambia | Duración | Curva |
|---|---|---|---|
| `data-reveal` | `opacity` 0 → 1, `y` 28 → 0 | 1 s, `stagger: 0.09` | `expo.out` |
| `data-count` | número 0 → valor | 1.6 s | `power3.out` |
| `data-words` | `opacity` 0.42 → 1 | `scrub: 0.6`, `stagger: 0.1` | `none` |
| `data-draw` | `strokeDashoffset` 1 → 0 | 1.8 s | `power2.inOut` |
| `data-grow-x` | `scaleX` 0 → 1 | `scrub: 0.5` | `none` |
| Lenis / `scrollToY` | scroll / salto a un capítulo | `lerp: 0.11` / 1.4 s | no determinado |
| `.site-header` | `translate` / fondo y borde | 0.55 s / 0.4 s | `--ease-expo` / `ease` |
| `.nav-link` | `background-size` / `color` | 0.45 s / 0.3 s | `--ease-expo` / `ease` |
| `.button` | colores / `scale` | 0.3 s | `ease` / `--ease-expo` |
| `.skip-link` / brillo `::before` | `translate` / `opacity` | 0.2 s / 0.5 s | `ease` |
| `.story-chapter` / sus hijos | `opacity` / `filter` | 0.45 s / 0.6 s | `ease` |
| `.story-chapter` | `translate` | 0.9 s | `--ease-expo` |
| `.story-poster` / `.story-canvas` / `.story-hint` | `opacity` | 1.1 s / 1.4 s / 0.5 s | `ease` |
| `.story-hint::before` | `@keyframes story-hint` | 2.4 s, `infinite` | `--ease-expo` |
| `.story-rail button::before` | `background-color` / `scale` | 0.4 s / 0.5 s | — / `--ease-expo` |
| `.finish-option` | `border-color`, `background-color` | 0.3 s | — |
| `Orrery` | progreso / puntero / acabado | `lambda` 5.5 / 3 / 5 | exponencial (`damp`) |

## Cómo añadir un patrón nuevo

1. Elige un atributo `data-*` y deja el marcado en el componente de servidor, con el estado
   final visible en el HTML. Ningún CSS que oculte a la espera del script.
2. Regístralo en `MotionRoot.tsx`, dentro del callback de `media.add(…)`, recorriendo
   `gsap.utils.toArray<HTMLElement>('[data-…]')`. El estado inicial lo pone GSAP (`gsap.set` o
   `fromTo`) y, si oculta contenido, solo bajo el pliegue, como `data-reveal`.
3. Añade a la función de limpieza lo que GSAP no revierte: listeners, texto, atributos y
   variables CSS que hayas escrito. Añade el atributo al comentario de cabecera de `MotionRoot`.
4. Prueba los tres modos: normal, `prefers-reduced-motion: reduce` y sin JavaScript. Los casos
   viven en `tests/e2e/page.spec.ts` y `tests/e2e/fallbacks.spec.ts`; `test` y `expect` se
   importan de `./fixtures`, que exige consola limpia.
5. Documéntalo aquí: para qué sirve, marcado, parámetros, modos, errores y su fila en la tabla.
