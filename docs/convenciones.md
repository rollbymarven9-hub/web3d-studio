# Convenciones de código

Lo que sigue describe cómo está escrito `apps/demo` y cómo debe escribirse cualquier sitio creado
a partir de él. Cuando una convención choca con el código existente, manda el código: se corrige
este documento o se abre un ADR, no se introduce un segundo estilo.

## Idioma

| Qué | Idioma |
|---|---|
| Identificadores, nombres de archivo, comentarios de código, mensajes de commit | Inglés |
| Skills, agentes, reglas, documentación de `docs/` | Español |
| Textos visibles del sitio | El idioma del cliente (la demo está en español) |

## Formato

No hay formateador configurado (ni Prettier ni Biome). Se sigue el estilo de `src/`:

- Dos espacios, punto y coma, comillas simples, coma final en listas de varias líneas.
- Sin límite automático de longitud. Se procura no pasar de 100 caracteres; en la demo lo cumple
  el 97 % de las líneas.
- Los tres archivos generados por `create-next-app` (`next.config.ts`, `eslint.config.mjs`,
  `playwright.config.ts`) conservan comillas dobles. No se reformatean por gusto.

ESLint usa `eslint-config-next` (`core-web-vitals` y `typescript`) sin reglas añadidas ni
desactivadas. Un `eslint-disable` necesita un comentario que explique por qué, y no se usa para
esquivar las reglas de hooks.

## TypeScript

- `strict: true`. Nada de `any`, ni de `@ts-ignore`. Si hace falta, `@ts-expect-error` con motivo.
- Importaciones internas con el alias `@/` (`@/lib/story`), nunca rutas relativas hacia arriba.
- `interface` para formas de objeto exportadas; `type` para uniones, tuplas y alias
  (`type Vec3 = readonly [number, number, number]`).
- Los datos de configuración son `readonly` y viven en `src/lib` (`CHAPTERS`, `FINISHES`, `site`).
- Constantes de módulo en `MAYÚSCULAS_CON_GUION`; funciones y variables en `camelCase`;
  componentes y tipos en `PascalCase`.
- Cada exportación pública lleva un comentario `/** … */` de una frase que diga qué devuelve o
  para qué sirve, no cómo está hecha.
- `npm run typecheck` ejecuta `next typegen && tsc --noEmit`: los tipos de ruta de Next
  (`LayoutProps`, `PageProps`) se generan, no se importan.

## Archivos y carpetas

```
src/app/            Rutas, layout, metadatos, CSS global
src/components/
  site/             Cabecera, pie, marca y aviso de arranque (BootMark)
  sections/         Secciones de contenido (servidor)
  story/            Héroe con scroll y escena 3D
  motion/           Animación de la página (un único componente cliente)
src/lib/            Lógica sin React ni DOM, datos del sitio, capacidades, guardián de arranque
tests/unit/         *.test.ts   (Vitest)
tests/e2e/          *.spec.ts   (Playwright) + fixtures.ts y helpers.ts
scripts/            *.mjs       (Node, sin dependencias fuera de las de desarrollo)
```

- Componentes: archivo `.tsx` con nombre en `PascalCase`, un componente exportado por archivo.
- Módulos de `lib`: archivo `.ts` con nombre en `kebab-case`. Los hooks empiezan por `use-`.
- `src/lib` no importa nada de `src/components`. La dependencia va en un solo sentido.

## React y Next.js

- Componente de servidor por defecto. `'use client'` solo en la hoja que necesita estado,
  efectos o APIs del navegador. Hoy son seis componentes (`BootMark`, `MotionRoot`, `StoryHero`,
  `StoryCanvas`, `Orrery`, `StudioEnvironment`) y dos módulos (`lib/gsap.ts`,
  `lib/use-capabilities.ts`).
- El HTML que sale del servidor está completo: todo el texto, la navegación y los enlaces
  existen sin JavaScript. Lo comprueba `fallbacks.spec.ts`.
- El único script en línea propio es el guardián de arranque (`src/lib/boot.ts`), en el `<head>`
  del layout: marca `<html data-js>` antes del primer pintado y retira la marca si la aplicación
  no llega a arrancar. Lo que el CSS oculte a la espera de JavaScript solo se oculta mientras
  `<html>` lleva esa marca; sin ella rige la variante `still` y todo se lee. Una media query
  puede ampliar el modo estático (movimiento reducido, pantalla pequeña), nunca decidir por sí
  sola que algo quede oculto, y tampoco una clase fija. Razones en el ADR-0011.
- Lo que depende del navegador (movimiento reducido, pantalla pequeña, WebGL, ahorro de datos)
  se lee con `useSyncExternalStore`, no con `useState` + `useEffect`: evita el parpadeo de
  hidratación y la regla `react-hooks/set-state-in-effect`. Las dos que son media queries
  (`usePrefersReducedMotion`, `useSmallStage`) comparten un almacén por consulta creado fuera
  del componente, para que `subscribe` no cambie en cada render.
- Nada de estado de React por fotograma ni por evento de scroll. Lo que cambia a 60 Hz se escribe
  en un objeto plano (`src/lib/progress-store.ts`) y se lee en `useFrame`.
- La escena se importa con `next/dynamic` y `ssr: false`, detrás de un póster del mismo tamaño.
- Antes de usar un API de Next.js se lee su página en `node_modules/next/dist/docs/`
  (`apps/demo/AGENTS.md`). El sitio es un export estático: no hay rutas de API, middleware,
  `next/image` con optimización ni componentes con caché.

## CSS

- Tailwind 4. Los tokens viven en `src/app/theme.css` (`@theme`): colores `ink`, `ink-raised`,
  `bone`, `mute`, `brass`, `brass-bright`, `ember`, `line`; curva `--ease-expo`; tamaños
  `display`, `title`, `statement`. No se escriben colores ni curvas sueltos en los componentes.
- Utilidades de Tailwind en el marcado para composición y espaciado. Lo que se repite o tiene
  estados se nombra como clase en `@layer components` (`globals.css` para la página, `story.css`
  para el héroe): `.button`, `.card`, `.section`, `.eyebrow`, `.story-*`.
- El estado se expresa con atributos, no con clases que se añaden y quitan: `data-mode`,
  `data-ready`, `data-active`, `data-scrolled`, `aria-current`.
- La variante `still:` cubre a la vez `prefers-reduced-motion: reduce`, una pantalla en la que
  el capítulo más alto no cabe en un escenario a pantalla completa (móvil tumbado, móvil
  estrecho, página ampliada al 200 %), un `<html>` sin `data-js` (sin JavaScript, o la aplicación
  no llegó a arrancar) y `data-mode="still"`. Todo lo que solo tiene sentido en la versión con
  scroll lleva su alternativa `still`.
- La lista de pantallas pequeñas existe dos veces, y tiene que ser la misma: en la variante
  `still` de `theme.css` y en `SMALL_STAGE` (`src/lib/story.ts`), que es la que lee
  `useSmallStage()`. `tests/unit/small-stage.test.ts` falla si dejan de coincidir. Sus umbrales
  van en `rem` (siguen al tamaño de letra del visitante) y salen de medir los capítulos: al
  cambiar el texto del héroe se vuelven a medir (ADR-0013).
- Los cortes por proporción de `story.css` son solo dos, `23/20` y `4/5`, y son los mismos que
  `WIDE_ASPECT` y `TALL_ASPECT` en `story.ts`: el CSS coloca el texto y la escena se encuadra con
  la misma frontera. La misma prueba unitaria rechaza un tercer corte.
- En un pseudo-elemento la variante envuelve al elemento, no al pseudo-elemento
  (`@variant still { &::before { … } }`).
- Una capa translúcida que empieza en mitad de la pantalla deja una línea donde empieza: con
  alfa mayor que cero, el redondeo a 8 bits ya resta un nivel de color al fondo. Un velo cubre
  toda la superficie y no llega a alfa cero (`docs/errores-conocidos.md`).
- Unidades de viewport dinámicas (`svh`, `dvh`) para alturas a pantalla completa.
- Ningún elemento se sale de su caja para «sangrar»: provoca scroll horizontal en móvil.
  `overflow-x: clip` en `body` es una red, no el arreglo.

## Escena 3D

- Una función pura en `src/lib` decide qué se ve para un progreso dado (`ringPose`, `cameraAt`,
  `stageFrame`). Tiene prueba unitaria. El componente solo la aplica.
- El objeto se encuadra en el sitio que deja el texto, medido en el DOM (`storyProgress.room`),
  no en una posición fija por tamaño de pantalla (ADR-0012). Lo que la escena necesita saber de
  la página le llega por el almacén; la escena no lee el DOM.
- Los datos de geometría se calculan una vez al cargar el módulo (`buildRing`). Lo declarado en
  JSX lo libera React Three Fiber al desmontar; lo que se crea a mano (`new`, `<primitive>`) se
  libera con `dispose()` explícito.
- Dentro de `useFrame` no se crean objetos de three.js (`new Vector3`, `new Color`): se reutilizan
  con `set` y `lerp`. Las funciones puras devuelven tuplas pequeñas; es el único gasto aceptado.
- Todo movimiento se integra con el delta de tiempo (`damp(actual, objetivo, lambda, dt)`), nunca
  con un incremento fijo por fotograma.
- `dpr` inicial acotado a 1,5; `frameloop` detenido hasta compilar los shaders y cuando el héroe
  sale de pantalla; vuelta al modo estático si se pierde el contexto WebGL o salta el error
  boundary.
- La escena publica sus cifras en `window.__orbe` (fotogramas, llamadas de dibujo, triángulos,
  progreso, `ready` y el rectángulo que ocupa el objeto en pantalla, en fracciones del
  escenario). Para saber que la escena dibuja, las pruebas esperan a `ready`, no a un tiempo;
  para saber dónde está el objeto leen ese rectángulo, no píxeles.
- Sin recursos de otro origen: ni HDRI de un CDN, ni fuentes, ni decodificadores remotos.

## Animación

- Una sola biblioteca: GSAP con ScrollTrigger. Se importa siempre desde `@/lib/gsap`, que es
  donde se registran los plugins.
- Toda animación se crea dentro de `useGSAP` (que la revierte al desmontar) y solo cuando el
  visitante no ha pedido menos movimiento: en la página, dentro de
  `gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', …)`; en el héroe, el
  ScrollTrigger no se crea en modo `still` y se deshace al entrar en él.
- Un `useGSAP` con `dependencies` lleva siempre `revertOnUpdate: true`; sin él solo revierte al
  desmontar y lo creado con el valor anterior sigue vivo.
- `MotionRoot` vive en el layout, que sobrevive a la navegación entre rutas: depende de
  `usePathname()` para deshacer lo de la página anterior y resolver sus selectores en la nueva.
- El estado inicial oculto lo pone GSAP, no el CSS: sin JavaScript todo es visible. Única
  excepción: los capítulos del héroe, que el CSS apila ocultos en modo scroll; por eso ese CSS
  solo se aplica mientras `<html>` lleva `data-js`.
- Lo que no es movimiento (el fondo de la cabecera al hacer scroll) puede quedar fuera de
  `matchMedia`, con un comentario que lo diga.
- Los elementos se marcan con atributos (`data-reveal`, `data-count`, `data-words`, `data-draw`,
  `data-grow-x`, `data-spotlight`); no se añaden refs por elemento.
- Solo `transform` y `opacity`, más `stroke-dashoffset` en trazos SVG (`data-draw`). Animar
  tamaño, posición o filtros necesita justificación medida.
- El texto que se ilumina con el scroll (`data-words`) no baja de la opacidad 0,42, que mantiene
  unos 3,5:1 de contraste. Las entradas breves (`data-reveal`) terminan siempre en opacidad 1.

Catálogo completo en `docs/patrones-animacion.md`.

## Accesibilidad

- Un `h1` por página, jerarquía de encabezados sin saltos, regiones con nombre.
- Enlace «saltar al contenido» como primer elemento enfocable.
- Foco siempre visible. Lo que se pulsa mide al menos 44 × 44 px (botones, índice de capítulos,
  selector de acabado) y los enlaces de texto, al menos 24 px, que es el mínimo de WCAG 2.2 AA
  (2.5.8). Lo mide `a11y.spec.ts` en escritorio y en móvil.
- El contenedor de la escena es decorativo (`aria-hidden`); lo que cuenta está en el HTML.
- Controles nativos: `a`, `button` (con `aria-current="step"` en el índice de capítulos) y
  `fieldset` con `input type="radio"` para elegir acabado, con su nota en `aria-live="polite"`.
- axe sin infracciones en el modo con scroll (primer y último capítulo), en el resto de la página
  y en el modo estático con movimiento reducido (`a11y.spec.ts`).
- Una cifra animada va en un elemento `aria-hidden` y su valor se repite en texto solo para
  lectores de pantalla (`sr-only`), dentro del encabezado o junto a él (`Specs.tsx`).

## Pruebas

- Lógica pura → Vitest en `tests/unit`. Comportamiento visible → Playwright en `tests/e2e`,
  contra el export de producción.
- `test` y `expect` se importan de `tests/e2e/fixtures.ts`, no de `@playwright/test`: su fixture
  `page` hace fallar cualquier prueba cuya página registre un error o aviso de consola, una
  excepción, una petición fallida o una respuesta 4xx/5xx. Lo que una prueba provoca a propósito
  (un 404, un script abortado) se afirma con `problemsOf(page)` y se retira; lo demás sigue
  fallando.
- Para saber que algo ha ocurrido se espera a su estado (`waitForScene`, un atributo, un rol), no
  a un tiempo. `waitForTimeout` queda para lo que no tiene estado al que esperar: ventanas de
  medida, demostrar que algo no ocurre y dejar asentarse una transición antes de pasar axe.
- No se amplía el filtro de ruido de consola ni se sube un umbral para que algo pase.

Detalle en `docs/pruebas.md`.

## Seguridad

- La CSP se genera en el build a partir de los hashes de los scripts en línea
  (`scripts/security-headers.mjs`). Añadir un origen externo es una decisión, no un parche.
- Sin `dangerouslySetInnerHTML` con datos que no sean constantes del repositorio. Hoy hay un
  solo uso: el guardián de arranque, cuyo hash entra en la CSP como el de cualquier otro script.
- Las variables `NEXT_PUBLIC_*` son públicas. Un secreto nunca llega al cliente ni al repositorio.
- Dependencias: versión fijada cuando una subida ha roto algo (three, Playwright), `npm audit`
  limpio y licencia anotada en `docs/componentes-terceros.md`.

## Git

Solo cuando el usuario lo pide (regla 3 de `CLAUDE.md`).

- Commits pequeños, en inglés, con el formato `tipo(ámbito): qué cambia` en imperativo:
  `feat(story): add finish picker`. Tipos: `feat`, `fix`, `perf`, `refactor`, `test`, `docs`,
  `chore`.
- Un commit no mezcla un cambio de comportamiento con un reformateo.
- No se versionan `node_modules/`, `.next/`, `out/`, `test-results/`, `.env*`,
  `.claude/settings.local.json` ni los originales de vídeo y modelos (`source/`).

Procedimiento en la skill `git-github`.
