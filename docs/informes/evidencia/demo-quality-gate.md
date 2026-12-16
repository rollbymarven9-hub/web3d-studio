# Control de calidad de la demo: última ejecución

`npm run gate:ci` desde la raíz del repositorio, 2026-12-16 11:51–11:56 UTC, Node v22.23.5 y
npm 10.9.9, código de salida 0. Es una copia de los informes que el control de calidad deja en
`apps/demo/test-results/`, carpeta que no se versiona. El contenedor no tiene GPU: WebGL se
dibujó por software, así que los FPS, el tiempo de bloqueo y la puntuación de rendimiento no
representan a un dispositivo real.

## Resumen

| Paso | Resultado | Duración | Última línea |
|---|---|---|---|
| Tipos (tsc) | ✅ pasa | 3 s | `✓ Types generated successfully` |
| Lint (eslint) | ✅ pasa | 4 s | `` |
| Pruebas unitarias | ✅ pasa | 1 s | `` |
| Compilación de producción | ✅ pasa | 5 s | `Wrote out/_headers (CSP allows 22 inline script hashes, no 'unsafe-inline' for scripts)` |
| Pruebas de navegador | ✅ pasa | 235 s | `  76 passed (3.9m)` |
| Dependencias (npm audit) | ✅ pasa | 0 s | `found 0 vulnerabilities` |
| Auditoría de lanzamiento | ✅ pasa | 0 s | `PASS` |
| Lighthouse | ✅ pasa | 65 s | `WebGL ran on the software rasteriser: blocking time and performance score are not representative.` |

**Resultado: todos los pasos pasan.**

## Pruebas unitarias

```text
 RUN  v5.1.2 /home/user/web3d-studio/apps/demo


 Test Files  4 passed (4)
      Tests  64 passed (64)
   Start at  11:51:27
   Duration  766ms (tests 88%, import 7%, transform 2%, worker 2%)
```

## Pruebas de navegador

Las líneas `[vitals]` son las métricas de laboratorio que imprime la prueba de métricas.

```text
Running 76 tests using 1 worker

  ✓   1 [desktop] › tests/e2e/a11y.spec.ts:18:7 › accesibilidad (axe, WCAG 2.2 A y AA) › historia en modo scroll: primer y último capítulo (5.5s)
  ✓   2 [desktop] › tests/e2e/a11y.spec.ts:29:7 › accesibilidad (axe, WCAG 2.2 A y AA) › resto de la página con todo revelado (6.7s)
  ✓   3 [desktop] › tests/e2e/a11y.spec.ts:40:7 › accesibilidad (axe, WCAG 2.2 A y AA) › tamaño de lo que se pulsa: 44 px los controles, 24 px los enlaces de texto (2.4s)
  ✓   4 [desktop] › tests/e2e/a11y.spec.ts:69:7 › accesibilidad (axe, WCAG 2.2 A y AA) › modo estático (movimiento reducido) (943ms)
  ✓   5 [desktop] › tests/e2e/fallbacks.spec.ts:13:7 › modos alternativos › movimiento reducido: historia estática, sin WebGL ni scroll suave (3.0s)
  ✓   6 [desktop] › tests/e2e/fallbacks.spec.ts:29:7 › modos alternativos › sin WebGL: se muestra la imagen fija y todo el contenido (3.0s)
  ✓   7 [desktop] › tests/e2e/fallbacks.spec.ts:45:7 › modos alternativos › ahorro de datos: no se descarga la escena 3D (3.0s)
  ✓   8 [desktop] › tests/e2e/fallbacks.spec.ts:60:7 › modos alternativos › sin JavaScript: el contenido completo sigue siendo legible (296ms)
  ✓   9 [desktop] › tests/e2e/fallbacks.spec.ts:95:7 › la aplicación no arranca › un script propio no carga: la historia se muestra completa enseguida (330ms)
  ✓  10 [desktop] › tests/e2e/fallbacks.spec.ts:119:7 › la aplicación no arranca › los scripts cargan pero nada se ejecuta: modo estático 3 s después de la carga (319ms)
  ✓  11 [desktop] › tests/e2e/fallbacks.spec.ts:133:7 › la aplicación no arranca › los scripts tardan más de 10 s: modo estático, y se queda en él aunque lleguen (2.6s)
  ✓  12 [desktop] › tests/e2e/page.spec.ts:5:7 › página › metadatos y estructura básica (368ms)
  ✓  13 [desktop] › tests/e2e/page.spec.ts:18:7 › página › todos los enlaces internos apuntan a algo que existe (373ms)
  ✓  14 [desktop] › tests/e2e/page.spec.ts:30:7 › página › el enlace de salto lleva el foco al contenido (407ms)
  ✓  15 [desktop] › tests/e2e/page.spec.ts:40:7 › página › las secciones aparecen al hacer scroll y no hay desbordamiento (1.9s)
  ✓  16 [desktop] › tests/e2e/page.spec.ts:58:7 › página › la página 404 existe y su enlace lleva a una portada que funciona (2.5s)
  ✓  17 [desktop] › tests/e2e/page.spec.ts:80:7 › página › cabeceras de seguridad y CSP estricta (14ms)
  ✓  18 [desktop] › tests/e2e/page.spec.ts:97:7 › página › robots.txt y sitemap.xml se generan (12ms)
  ✓  19 [desktop] › tests/e2e/story.spec.ts:14:7 › historia 3D › carga sin errores y la escena dibuja geometría real (3.7s)
  ✓  20 [desktop] › tests/e2e/story.spec.ts:40:7 › historia 3D › los capítulos y la cámara siguen al scroll (6.1s)
  ✓  21 [desktop] › tests/e2e/story.spec.ts:68:7 › historia 3D › el selector de acabado cambia el material del modelo (2.6s)
  ✓  22 [desktop] › tests/e2e/story.spec.ts:81:7 › historia 3D › el carril de capítulos se puede usar con teclado (2.8s)
  ✓  23 [desktop] › tests/e2e/story.spec.ts:91:7 › historia 3D › el foco nunca cae en un capítulo que no se ve (3.7s)
  ✓  24 [desktop] › tests/e2e/story.spec.ts:101:7 › historia 3D › el objeto 3D nunca queda debajo del texto (9.1s)
  ✓  25 [desktop] › tests/e2e/story.spec.ts:112:7 › historia 3D › el póster está donde aparece la escena (2.4s)
  ✓  26 [desktop] › tests/e2e/story.spec.ts:142:7 › historia 3D › deja de renderizar cuando la historia sale de pantalla (4.4s)
  ✓  27 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 1024×768 (tableta apaisada): el objeto 3D no queda debajo del texto (6.0s)
  ✓  28 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 1180×820 (tableta apaisada grande): el objeto 3D no queda debajo del texto (6.1s)
  ✓  29 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 1280×1024 (ventana casi cuadrada, formato ancho): el objeto 3D no queda debajo del texto (6.1s)
  ✓  30 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 900×1000 (ventana casi cuadrada, formato apilado): el objeto 3D no queda debajo del texto (5.9s)
  ✓  31 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 820×1180 (tableta vertical): el objeto 3D no queda debajo del texto (6.2s)
  ✓  32 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 390×664 (móvil con las barras del navegador): el objeto 3D no queda debajo del texto (5.8s)
  ✓  33 [desktop] › tests/e2e/viewports.spec.ts:37:9 › el héroe en otros tamaños de pantalla › 360×640 (móvil pequeño): el objeto 3D no queda debajo del texto (5.7s)
  ✓  34 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 800×416: cada capítulo cabe en el escenario (2.1s)
  ✓  35 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 1024×416: cada capítulo cabe en el escenario (2.1s)
  ✓  36 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 1920×416: cada capítulo cabe en el escenario (2.0s)
  ✓  37 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 800×544: cada capítulo cabe en el escenario (2.1s)
  ✓  38 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 360×544: cada capítulo cabe en el escenario (2.0s)
  ✓  39 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 540×544: cada capítulo cabe en el escenario (1.9s)
  ✓  40 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 320×616: cada capítulo cabe en el escenario (1.8s)
  ✓  41 [desktop] › tests/e2e/viewports.spec.ts:61:9 › el héroe en otros tamaños de pantalla › 320×737: cada capítulo cabe en el escenario (1.8s)
  ✓  42 [desktop] › tests/e2e/viewports.spec.ts:83:9 › el héroe en otros tamaños de pantalla › 667×375 (móvil pequeño en horizontal): historia estática y completa (2.9s)
  ✓  43 [desktop] › tests/e2e/viewports.spec.ts:83:9 › el héroe en otros tamaños de pantalla › 844×390 (móvil en horizontal): historia estática y completa (2.9s)
  ✓  44 [desktop] › tests/e2e/viewports.spec.ts:83:9 › el héroe en otros tamaños de pantalla › 683×325 (portátil ampliado al 200 %): historia estática y completa (2.9s)
  ✓  45 [desktop] › tests/e2e/viewports.spec.ts:83:9 › el héroe en otros tamaños de pantalla › 799×600 (ventana ancha y estrecha): historia estática y completa (3.0s)
  ✓  46 [desktop] › tests/e2e/viewports.spec.ts:83:9 › el héroe en otros tamaños de pantalla › 320×454 (móvil estrecho): historia estática y completa (3.0s)
  ✓  47 [desktop] › tests/e2e/viewports.spec.ts:83:9 › el héroe en otros tamaños de pantalla › 360×540 (móvil bajo): historia estática y completa (3.0s)
  ✓  48 [desktop] › tests/e2e/viewports.spec.ts:99:7 › el héroe en otros tamaños de pantalla › girar el móvil: del escenario a la historia estática y de vuelta (5.1s)
[vitals] {"project":"desktop","lcpMs":128,"cls":0,"softwareFps":20.9,"drawCalls":17,"triangles":18274,"dpr":1}
  ✓  49 [desktop] › tests/e2e/vitals.spec.ts:9:5 › métricas de laboratorio: LCP, CLS y bucle de render (7.9s)
  ✓  50 [mobile] › tests/e2e/a11y.spec.ts:18:7 › accesibilidad (axe, WCAG 2.2 A y AA) › historia en modo scroll: primer y último capítulo (5.2s)
  ✓  51 [mobile] › tests/e2e/a11y.spec.ts:29:7 › accesibilidad (axe, WCAG 2.2 A y AA) › resto de la página con todo revelado (6.5s)
  ✓  52 [mobile] › tests/e2e/a11y.spec.ts:40:7 › accesibilidad (axe, WCAG 2.2 A y AA) › tamaño de lo que se pulsa: 44 px los controles, 24 px los enlaces de texto (2.1s)
  ✓  53 [mobile] › tests/e2e/a11y.spec.ts:69:7 › accesibilidad (axe, WCAG 2.2 A y AA) › modo estático (movimiento reducido) (899ms)
  ✓  54 [mobile] › tests/e2e/fallbacks.spec.ts:13:7 › modos alternativos › movimiento reducido: historia estática, sin WebGL ni scroll suave (3.1s)
  ✓  55 [mobile] › tests/e2e/fallbacks.spec.ts:29:7 › modos alternativos › sin WebGL: se muestra la imagen fija y todo el contenido (3.0s)
  ✓  56 [mobile] › tests/e2e/fallbacks.spec.ts:45:7 › modos alternativos › ahorro de datos: no se descarga la escena 3D (3.1s)
  ✓  57 [mobile] › tests/e2e/fallbacks.spec.ts:60:7 › modos alternativos › sin JavaScript: el contenido completo sigue siendo legible (295ms)
  ✓  58 [mobile] › tests/e2e/fallbacks.spec.ts:95:7 › la aplicación no arranca › un script propio no carga: la historia se muestra completa enseguida (282ms)
  ✓  59 [mobile] › tests/e2e/fallbacks.spec.ts:119:7 › la aplicación no arranca › los scripts cargan pero nada se ejecuta: modo estático 3 s después de la carga (282ms)
  ✓  60 [mobile] › tests/e2e/fallbacks.spec.ts:133:7 › la aplicación no arranca › los scripts tardan más de 10 s: modo estático, y se queda en él aunque lleguen (2.5s)
  ✓  61 [mobile] › tests/e2e/page.spec.ts:5:7 › página › metadatos y estructura básica (285ms)
  ✓  62 [mobile] › tests/e2e/page.spec.ts:18:7 › página › todos los enlaces internos apuntan a algo que existe (427ms)
  ✓  63 [mobile] › tests/e2e/page.spec.ts:30:7 › página › el enlace de salto lleva el foco al contenido (383ms)
  ✓  64 [mobile] › tests/e2e/page.spec.ts:40:7 › página › las secciones aparecen al hacer scroll y no hay desbordamiento (1.9s)
  ✓  65 [mobile] › tests/e2e/page.spec.ts:58:7 › página › la página 404 existe y su enlace lleva a una portada que funciona (2.2s)
  ✓  66 [mobile] › tests/e2e/page.spec.ts:80:7 › página › cabeceras de seguridad y CSP estricta (11ms)
  ✓  67 [mobile] › tests/e2e/page.spec.ts:97:7 › página › robots.txt y sitemap.xml se generan (10ms)
  ✓  68 [mobile] › tests/e2e/story.spec.ts:14:7 › historia 3D › carga sin errores y la escena dibuja geometría real (3.4s)
  ✓  69 [mobile] › tests/e2e/story.spec.ts:40:7 › historia 3D › los capítulos y la cámara siguen al scroll (5.9s)
  ✓  70 [mobile] › tests/e2e/story.spec.ts:68:7 › historia 3D › el selector de acabado cambia el material del modelo (4.3s)
  ✓  71 [mobile] › tests/e2e/story.spec.ts:81:7 › historia 3D › el carril de capítulos se puede usar con teclado (2.8s)
  ✓  72 [mobile] › tests/e2e/story.spec.ts:91:7 › historia 3D › el foco nunca cae en un capítulo que no se ve (3.3s)
  ✓  73 [mobile] › tests/e2e/story.spec.ts:101:7 › historia 3D › el objeto 3D nunca queda debajo del texto (8.8s)
  ✓  74 [mobile] › tests/e2e/story.spec.ts:112:7 › historia 3D › el póster está donde aparece la escena (2.3s)
  ✓  75 [mobile] › tests/e2e/story.spec.ts:142:7 › historia 3D › deja de renderizar cuando la historia sale de pantalla (4.6s)
[vitals] {"project":"mobile","lcpMs":108,"cls":0,"softwareFps":28.2,"drawCalls":17,"triangles":18274,"dpr":1}
  ✓  76 [mobile] › tests/e2e/vitals.spec.ts:9:5 › métricas de laboratorio: LCP, CLS y bucle de render (7.6s)

  76 passed (3.9m)
```

## Auditoría de lanzamiento

El aviso `js-weight` sigue abierto: no se subió el presupuesto para taparlo.

```text
Audit of /home/user/web3d-studio/apps/demo/out — 4 page(s)
  0 error(s), 1 warning(s), 0 note(s); total weight 2.41 MB
  WARNING js-weight: JavaScript totals 1601 KB uncompressed (budget 900 KB)
PASS
```

## Lighthouse

El primer intento del perfil móvil falló y el script lo repitió una vez, como está previsto.

```text
Runtime error encountered: Something went wrong with recording the trace over your page load. Please run Lighthouse again. (NO_NAVSTART)
[mobile] Lighthouse attempt 1 failed
┌─────────┬───────────────────┬─────────────┬───────────────┬───────────────┬─────┬───────┬───────┬───────┬───────┬────────────┐
│ (index) │ run               │ performance │ accessibility │ bestPractices │ seo │ fcpMs │ lcpMs │ tbtMs │ cls   │ transferKb │
├─────────┼───────────────────┼─────────────┼───────────────┼───────────────┼─────┼───────┼───────┼───────┼───────┼────────────┤
│ 0       │ 'mobile'          │ 68          │ 100           │ 100           │ 100 │ 754   │ 754   │ 14224 │ 0     │ 543        │
│ 1       │ 'desktop'         │ 70          │ 100           │ 100           │ 100 │ 209   │ 209   │ 1419  │ 0     │ 543        │
│ 2       │ 'mobile-no-webgl' │ 96          │ 100           │ 100           │ 100 │ 806   │ 806   │ 213   │ 0.013 │ 328        │
└─────────┴───────────────────┴─────────────┴───────────────┴───────────────┴─────┴───────┴───────┴───────┴───────┴────────────┘
WebGL ran on the software rasteriser: blocking time and performance score are not representative.
```
