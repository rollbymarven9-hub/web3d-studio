# Arquitectura

Cómo está montado el entorno y cómo funciona por dentro la implementación de referencia
(`apps/demo`). Las razones de cada decisión están en `docs/decisiones/`.

## 1. El entorno, de un vistazo

```
Usuario
  │  encargo
  ▼
Sesión principal de Claude Code ── lee ──► CLAUDE.md, .claude/rules/ (según los archivos tocados)
  │  reparte encargos cerrados              .claude/skills/  (procedimientos del estudio)
  ▼                                               │ remiten a
.claude/agents/ (10 especialistas)          .claude/references/ (terceros, fijado por hash)
  │  usan
  ├──► herramientas de archivo y terminal ──► scripts/ (control de calidad, pruebas MCP, …)
  └──► servidores MCP (.mcp.json): playwright, chrome-devtools, pmndrs-docs
                                                  │
apps/<sitio>/  ◄── se crea desde apps/demo ───────┘  navegan y miden el sitio compilado
docs/          ◄── todo lo decidido y aprendido queda aquí
hermes/        ◄── el mismo método, empaquetado para Hermes Agent
```

| Pieza | Responsabilidad | Se comprueba con |
|---|---|---|
| `CLAUDE.md` | Reglas de operación y mapa del proyecto; se carga siempre | `npm run env:check` |
| `.claude/rules/` | Reglas cortas que se cargan al tocar ciertos archivos | `npm run env:check` |
| `.claude/skills/` | Veinte procedimientos del estudio, en español | `npm run env:check` |
| `.claude/references/` | Skills y documentación de terceros, sin modificar | `npm run skills:verify` |
| `.claude/agents/` | Diez subagentes con su manual | `npm run env:check` |
| `.mcp.json` + `scripts/mcp/` | Servidores MCP y su lanzador | `npm run mcp:test -- --deep` |
| `.claude/settings.json` | Permisos y servidores MCP habilitados | `npm run env:check` |
| `scripts/quality-gate.sh` | Control de calidad de un sitio | `npm run gate` |
| `apps/demo/` | Implementación de referencia y plantilla de sitios nuevos | `npm run gate` |
| `hermes/` | Plugin `web-studio` y skills para Hermes Agent | `hermes/tests/` (pytest) |

## 2. Capas de un sitio

```
src/app/         Documento: layout, página, metadatos, robots, sitemap, CSS (tokens y componentes)
src/components/  site/ (cabecera, pie)  sections/ (contenido)  story/ (hero 3D)  motion/ (movimiento)
src/lib/         Lógica pura y almacenes: matemáticas, guion, geometría, capacidades, scroll, arranque
tests/           unit/ (Vitest, sobre src/lib)   e2e/ (Playwright, sobre el export)
scripts/         Cabeceras de seguridad, servidor de vista previa, capturas, Lighthouse, imagen OG
```

Regla de dependencia: `app` → `components` → `lib`. `lib` no importa de `components` y no toca el
DOM salvo en los módulos que lo declaran (`use-capabilities`, `webgl`, `scroll`, `boot`).

## 3. Qué ocurre al abrir la página

1. **HTML completo desde el build.** `page.tsx` es un componente de servidor: cabecera, hero con
   todos los capítulos como texto, secciones y pie salen ya en el HTML. Sin JavaScript se lee todo.
2. **Guardián de arranque** (`src/lib/boot.ts`, ADR-0011). Un script en línea del `<head>` pone
   `<html data-js="loading">` antes del primer pintado: solo entonces el CSS monta el hero como
   escenario, con un capítulo a la vista. Si la aplicación no arranca (un script propio no carga,
   pasan 3 s desde `load` o 10 s en total), retira el atributo y los capítulos se leen apilados.
3. **Hidratación.** Solo son cliente `BootMark`, `MotionRoot`, `StoryHero` y lo que cuelga de
   ellos. `BootMark` avisa al guardián y deja `data-js="ready"`.
4. **Decisión de capacidades** (`src/lib/use-capabilities.ts`, con `useSyncExternalStore`):
   - `usePrefersReducedMotion()` → si el sistema pide movimiento reducido, modo estático.
   - `useSmallStage()` → verdadero cuando la pantalla es demasiado pequeña para el escenario: el
     capítulo más alto no cabe en una pantalla completa (móvil en horizontal, móvil estrecho,
     página ampliada al 200 %). La lista de tamaños es `SMALL_STAGE` en `src/lib/story.ts`
     (ADR-0013). Sigue en vivo el giro, el cambio de tamaño y el zoom.
   - `useCanRender3D()` → falso con `Save-Data`, sin WebGL (`src/lib/webgl.ts` hace la sonda una
     vez y libera el contexto) o si el guardián ya se había rendido cuando la aplicación llegó.
   El hero publica el resultado en `data-mode="still" | "scroll"`; el CSS responde con la variante
   `still` de `src/app/theme.css`, que también se aplica sola con `prefers-reduced-motion: reduce`,
   con esa misma lista de pantallas pequeñas o cuando `<html>` no lleva `data-js`.
5. **Carga diferida de la escena.** `StoryCanvas` se importa con `next/dynamic` y `ssr: false`,
   arrancado con `requestIdleCallback` (límite 1500 ms). Debajo hay un póster (`Poster`), así que
   el primer pintado no espera al 3D.
6. **Escena lista.** El canvas compila los shaders, dibuja y avisa (`onReady`). Si la escena lanza
   un error (lo recoge `CanvasBoundary`) o el contexto WebGL se pierde (`onLost`), el hero vuelve
   al modo estático: `still = reducedMotion || smallStage || !capable || failed`.
7. **Ida y vuelta.** Cuando `still` cambia con la página abierta (se gira el móvil, se activa el
   movimiento reducido), el canvas se desmonta y avisa (`onGone`): el póster vuelve a cubrir
   hasta que la escena nueva esté lista. La pérdida de contexto que provoca ese desmontaje no
   cuenta como avería (`docs/errores-conocidos.md`).

## 4. Flujo del scroll a la escena

```
scroll del usuario
   │  Lenis suaviza y notifica a ScrollTrigger            (MotionRoot)
   ▼
ScrollTrigger del hero ── escribe ──► storyProgress.target   (src/lib/progress-store.ts)
   │  al cambiar de capítulo: setActive(...)                  único estado de React implicado
   ▼
useFrame (Orrery) ── damp(actual, target, 5.5, dt) ──► progreso suavizado
   ├──► ringPose(i, progreso, t)   posición y giro de cada anillo      (src/lib/story.ts)
   ├──► cameraAt(progreso)         plano de cámara                     (src/lib/story.ts)
   ├──► stageFrame(aspecto, sitio, progreso, plano)
   │                               escala y encuadre en el hueco que deja el texto
   └──► sceneStats                 contadores y caja del objeto, en window.__orbe

texto del hero (DOM)
   │  ResizeObserver sobre el escenario y cada capítulo       (StoryHero)
   ▼
storyProgress.room ── borde derecho de la columna, borde superior de cada capítulo,
                      alto de la cabecera y posición del carril, en fracciones del escenario
```

- `storyProgress` es un objeto plano, **no** estado de React: actualizar estado en cada evento de
  scroll volvería a renderizar el árbol decenas de veces por segundo.
- El puntero (`pointerX`, `pointerY`) y el acabado elegido (`finish`) viajan por el mismo almacén.
- Poses, cámara y encuadre son funciones puras con pruebas unitarias; el componente solo aplica
  sus resultados. Así el guion se prueba sin navegador.
- **El objeto se encuadra en el sitio que deja el texto** (ADR-0012). `StoryHero` mide el texto y
  lo deja en `storyProgress.room`; `stageFrame` reduce el objeto hasta que cabe entero en ese
  hueco y, en los planos cercanos, lo desplaza para que salga por el lado contrario al texto.
  `Orrery` lo aplica con la escala del grupo y con `camera.setViewOffset`, que traslada la imagen
  sin deformar la perspectiva. Sin esa medida, el objeto quedaba debajo del texto en tabletas
  apaisadas, ventanas casi cuadradas y móviles bajos.
- `sceneStats` expone fotogramas, draw calls, triángulos, progreso, acabado, DPR, la escala del
  objeto y la caja que puede ocupar en pantalla (`left`, `top`, `right`, `bottom`, en fracciones
  del escenario): con ella las pruebas comprueban que no pisa el texto sin mirar píxeles. Draw
  calls, triángulos y DPR se actualizan cada 15 fotogramas; `ready` pasa a verdadero tras 3.

## 5. Rendimiento por diseño

| Mecanismo | Dónde |
|---|---|
| El 3D no bloquea el primer pintado: chunk diferido y póster | `StoryHero`, `Poster` |
| Quien no va a ver 3D no lo descarga | `use-capabilities`, `data-mode` |
| Shaders compilados antes del primer fotograma | `StoryCanvas` (`compileAsync` si la extensión existe) |
| Bucle apagado fuera de pantalla | `IntersectionObserver` → `running` → `frameloop` |
| Resolución adaptativa | `PerformanceMonitor` en `StoryCanvas` |
| Entorno de reflejos sin descarga | `StudioEnvironment` (ADR-0003) |
| Geometría propia, sin modelos externos | `src/lib/ring-geometry.ts` |
| Fuentes locales sin salto de layout | `next/font/local`, `src/app/fonts/` |

Mediciones reales y sus límites: `docs/informes/informe-final.md`.

## 6. Seguridad por diseño

- Sin servidor ni datos de usuario: superficie mínima (ADR-0002).
- CSP estricta por hashes, regenerada en cada build (ADR-0004); más `nosniff`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`.
- Ningún origen externo en tiempo de ejecución: fuentes, entorno y geometría son locales.
- Dependencias con lockfile y `npm audit --omit=dev` en el control de calidad.
- Herramientas del agente: versiones fijadas, permisos explícitos, material de terceros con hash
  (ADR-0005, ADR-0006).

## 7. Estrategia de pruebas

| Nivel | Qué asegura |
|---|---|
| Unitario (Vitest) | El guion: matemáticas, poses, cámara, encuadre y geometría; y que CSS y TypeScript usan los mismos umbrales |
| Navegador (Playwright sobre `out/`) | Escena, scroll, navegación, cabeceras, consola limpia, móvil y escritorio |
| Otros tamaños (`viewports.spec.ts`) | El objeto no pisa el texto en tabletas, ventanas casi cuadradas y móviles bajos; cada capítulo cabe en el escenario más pequeño; por debajo, modo estático; girar el móvil |
| Accesibilidad (axe) | WCAG A y AA en modo completo y estático |
| Degradación | Movimiento reducido, pantalla demasiado pequeña, sin WebGL, `Save-Data`, sin JavaScript y los tres casos en que la aplicación no arranca |
| Métricas | LCP, CLS y bucle de render; Lighthouse en tres pasadas |
| Entorno | `env:check`, `skills:verify`, `mcp:test` |

Procedimiento: `docs/pruebas.md`.

## 8. Puntos de extensión

| Quiero | Dónde |
|---|---|
| Un sitio nuevo | `npm run new:site -- <nombre>` y skill `nuevo-sitio-3d` |
| Otro capítulo en la historia | `CHAPTERS` y las funciones de `src/lib/story.ts`, con su prueba |
| Otro texto en los capítulos | Cambiarlo y pasar `viewports.spec.ts`: si un capítulo ya no cabe, mover `SMALL_STAGE` (ADR-0013) |
| Otra sección de contenido | Componente de servidor en `src/components/sections/` y añadirlo a `page.tsx` |
| Otro efecto de movimiento | Patrón `data-*` en `MotionRoot` (`docs/patrones-animacion.md`) |
| Un modelo GLB | Skill `modelos-3d`; contar su peso en el presupuesto |
| Un origen externo | Ampliar la CSP en `scripts/security-headers.mjs`, con motivo |
| Lógica de servidor | Skill `integracion-apis` y un ADR que sustituya al 0002 para ese sitio |
| Un servidor MCP | `docs/mcp.md`, sección «Añadir un servidor» |
