# Informe final — Web3D Studio

Fecha: 2026-12-16. Todo lo que este informe da por comprobado se ejecutó ese día en el contenedor
en la nube de la sesión (Ubuntu 24.04, 4 núcleos, sin GPU). Lo que no se pudo comprobar aparece
como «no verificado», con su motivo. Las cifras salen de los registros de cada comando; cuando
una cifra es mala, también está.

## 1. Resumen

- **Entorno de Claude Code para sitios web 3D**: 10 agentes, 20 skills propias, 4 reglas,
  permisos de proyecto, 3 servidores MCP, un control de calidad automatizado, un generador de
  sitios y la base de conocimiento (`CLAUDE.md` y `docs/`).
- **Sitio 3D de referencia** (`apps/demo`): una página con una escena dirigida por el scroll, que
  sirve de plantilla para sitios nuevos. Pasa el control de calidad completo (sección 4).
- **Plugin `web-studio` para Hermes Agent** (`hermes/`): 3 herramientas, 4 skills, el comando
  `/webstudio` y una plantilla de sitio con tres tipos de hero. Probado aquí con una instalación
  temporal de Hermes; **no instalado en tu servidor de Hostinger**, al que esta sesión no llega.
- **Guardado, pero no publicado**: el proyecto está en un repositorio privado de GitHub que
  creaste tú, subido a su rama principal a petición tuya. No hay pull requests ni despliegues.
  También se entregó como archivo comprimido.
- **Lo más importante que queda sin verificar**: el vídeo que indicaste no se pudo ver (solo su
  título y descripción); el rendimiento se midió sin GPU y no representa a un dispositivo real;
  solo se probó Chromium; los agentes cargan en Claude Code pero no se han ejercitado en un
  encargo real.

## 2. Qué se pidió y qué se hizo

### 2.1 Los vídeos

- **El vídeo que indicaste** («Como criar um site de R$ 30.000 em 35 minutos», de Rodrigo do
  Carmo, `https://youtu.be/6FQTHoePULs`): **no se ha visto ni transcrito**. Desde esta sesión solo
  se pudieron leer su título y su descripción, que anuncian un flujo de Claude con Higgsfield.
  Los servicios de terceros que extraen transcripciones se descartaron: suponen enviar la
  petición a intermediarios desconocidos y el modo de permisos de la sesión lo bloqueó. Lo que
  hay en el plugin implementa esa técnica (hero cinematográfico generado como vídeo y gobernado
  por el scroll) a partir de documentación pública y de una implementación propia; no es una
  copia de los pasos del vídeo, que no conozco.
- **El segundo vídeo, sobre sitios 3D**: se investigó solo con búsqueda web. Los candidatos
  encontrados fueron «Claude and Higgsfield MCP Webdesign Tutorial» (Ferdy), «Build an Awwward
  Winning Playable 3D Website with Claude Code + TestSprite 4.0»
  (`https://www.youtube.com/watch?v=RJUpDgfuO_c`) y «How I Build 3D Cinematic Motion Websites
  using Claude (FREE)» (`https://www.youtube.com/watch?v=j3mWBCzzTsI`). Ninguno se ha visto. De
  ahí sale la decisión de cubrir las dos técnicas: escena 3D en tiempo real (three.js) y hero por
  secuencia de fotogramas.

### 2.2 La misión, paso a paso

| N.º | Paso pedido | Estado | Dónde está la evidencia |
|---|---|---|---|
| 1 | Auditar Claude Code y el equipo | Hecho | `docs/auditoria-entorno.md` |
| 2 | Detectar skills y plugins existentes | Hecho, salvo dos lecturas en el Mac que el modo de permisos bloqueó | `docs/auditoria-entorno.md`, secciones 2 y 3 |
| 3 | Investigar integraciones oficiales | Hecho | `docs/componentes-terceros.md`, `docs/mcp.md` |
| 4 | Diseñar la arquitectura de agentes | Hecho | `docs/agentes.md`, `docs/decisiones/0010-agentes-y-orquestacion.md` |
| 5 | Presentar el inventario | Hecho | Sección 3 de este informe |
| 6 | Instalar y configurar lo seguro | Hecho | `npm run mcp:test`, `npm run skills:verify` (sección 4) |
| 7 | Crear las skills que faltaban | Hecho: 20 | `.claude/skills/` |
| 8 | Configurar `CLAUDE.md` y la documentación | Hecho | `CLAUDE.md`, `docs/` |
| 9 | Pruebas de integración | Hecho | `docs/informes/evidencia/` |
| 10 | Prueba de desarrollo con una página 3D local | Hecho, sin desplegarla | `apps/demo`, sección 4 |
| 11 | Corregir los errores encontrados | Hecho | `docs/errores-conocidos.md`, sección 5 |
| 12 | Informe final | Este documento | |

## 3. Inventario

### 3.1 Componentes instalados y verificados

| Componente | Versión | Dónde | Cómo se verificó |
|---|---|---|---|
| `@playwright/mcp` (Microsoft) | 0.0.87, fijada | `package.json` de la raíz | `npm run mcp:test -- --deep` |
| `chrome-devtools-mcp` (equipo de Chrome DevTools) | 1.16.0, fijada | `package.json` de la raíz | `npm run mcp:test -- --deep` |
| Documentación de pmndrs (servidor MCP remoto) | la que sirve el servicio | `.mcp.json` | `npm run mcp:test -- --deep` |
| Referencias de terceros: three.js, GSAP, calidad web, diseño frontend | 41 archivos de 5 fuentes, fijados por commit y SHA-256 | `.claude/references/`, `skills.lock.json` | `npm run skills:verify` |
| Next.js, React, React DOM | 16.5.2, 19.3.1, 19.3.1 | `apps/demo` | Control de calidad |
| three, React Three Fiber, Drei | 0.182.0 (fijada), 9.8.2, 10.7.9 | `apps/demo` | Control de calidad |
| GSAP y `@gsap/react`, Lenis | 3.15.1 y 2.1.2, 1.3.30 | `apps/demo` | Control de calidad |
| Tailwind CSS, TypeScript | 4.3.3, 5.9.3 | `apps/demo` | Control de calidad |
| Vitest, Playwright, axe para Playwright | 5.1.2, 1.63.0, 4.14.1 | `apps/demo` | Control de calidad |

Licencias y motivos de cada elección: `docs/componentes-terceros.md`. Tres avisos que no
conviene pasar por alto:

- La licencia de GSAP no es MIT. Su texto se leyó: permite usarlo sin coste en sitios web,
  también comerciales, y prohíbe usarlo en constructores visuales de animación que compitan con
  Webflow, que es quien la concede.
- Las licencias del resto son las que declara cada paquete, sin auditoría legal.
- El JavaScript compilado no conserva los avisos de copyright de las bibliotecas (sección 7).

### 3.2 Componentes que ya existían y se reutilizan

| Componente | Uso |
|---|---|
| Claude Code 2.1.348 y sus skills integradas (`/code-review`, `/security-review`, `/simplify`) | Revisión de código y de seguridad: no se duplicó con plugins |
| Chromium de Playwright 1.63.0 del contenedor | Pruebas de navegador y servidores MCP |
| Node.js 22, npm, Python 3, ffmpeg del contenedor | Compilación, pruebas, auditoría de lanzamiento y extracción de fotogramas |
| Conector oficial de Figma de tu cuenta | Disponible en la sesión; **no se hizo ninguna llamada** para no gastar el cupo de tu plan |

### 3.3 Componentes no instalados y por qué

| Componente | Motivo |
|---|---|
| Context7 (documentación de bibliotecas) | Probado: sin clave responde al saludo pero las consultas fallan por cuota. Queda como opcional |
| Servidores MCP de GitHub, Vercel, Supabase, Neon y Sentry | Necesitan cuenta o credenciales tuyas. Documentados como opcionales en `docs/mcp.md` |
| Higgsfield (generación de imagen y vídeo) | De pago por créditos. No se ha conectado ni probado |
| Blender MCP | Descartado tras leer su código: ejecuta Python arbitrario, su socket no tiene autenticación, envía telemetría por defecto y se instala con `curl … \| sh`. No se ejecutó |
| Blender y Figma como programas | No están en el contenedor. El flujo de modelos parte de un GLB ya exportado (skill `modelos-3d`) |
| CLI de Vercel, Netlify o Wrangler | Desplegar requiere tu autorización; la skill `despliegue` describe el procedimiento, sin ejecutar |
| Motion (biblioteca de animación) | Una sola biblioteca de animación: GSAP (`docs/decisiones/0008-una-biblioteca-de-animacion.md`) |
| Skills de `vercel-labs/agent-skills` y `EnzeD/r3f-skills` | Sin archivo de licencia: no se copia material sin licencia clara |
| Plugins oficiales `code-review`, `pr-review-toolkit`, `feature-dev`, `security-guidance` | Duplican lo integrado en Claude Code o añaden hooks en cada turno |
| `GoogleChrome/modern-web-guidance` | Se declara obligatorio para toda tarea web, ejecuta `npx …@latest` cada vez y envía las búsquedas con telemetría |
| Servicios de transcripción de YouTube | Envían la petición a intermediarios desconocidos |
| Nada en `~/.claude` de ningún equipo | Todo vive en el repositorio: se instala al abrir la carpeta, no en tu usuario |

Lista completa, con lo evaluado y descartado: `docs/componentes-terceros.md`.

### 3.4 Skills propias

Veinte, en `.claude/skills/`, escritas en español y en el formato oficial de Claude Code. Así
cubren las dieciocho áreas pedidas:

| Área pedida | Skill o recurso |
|---|---|
| Arquitectura de software | `arquitectura-web3d`, `protocolo-proyecto` |
| Frontend avanzado | `frontend-next` |
| Desarrollo web 3D | `escena-3d`, `modelos-3d`, `hero-cinematografico` |
| Three.js y React Three Fiber | `escena-3d`, las referencias fijadas y el servidor `pmndrs-docs` |
| GSAP | `animacion-scroll` y la referencia oficial de GreenSock |
| UI/UX | `direccion-visual` |
| Figma | Conector oficial de la cuenta (sin skill propia; no se llamó) |
| Seguridad web | `seguridad-web` |
| Rendimiento | `rendimiento-web` |
| Testing automatizado | `pruebas-web`, `control-calidad` |
| Accesibilidad WCAG | `accesibilidad-wcag` |
| SEO técnico | `seo-tecnico` |
| Integración de APIs | `integracion-apis` |
| Git y GitHub | `git-github` |
| Deployment y DevOps | `despliegue` |
| Debugging | `depuracion-web3d` |
| Code review | Integrado en Claude Code (`/code-review`, `/security-review`) |
| Ingeniería de prompts | `prompts-y-briefs` |

La vigésima, `nuevo-sitio-3d`, guía la creación de un sitio a partir de la demo.

### 3.5 Servidores MCP conectados y probados

| Servidor | Herramientas | Prueba real |
|---|---|---|
| `playwright` | 25 (24 utilizables: `browser_run_code_unsafe` está denegada) | Abre la demo compilada, espera a la escena y lee sus contadores |
| `chrome-devtools` | 37 | Lo mismo, y una traza de rendimiento hecha a mano |
| `pmndrs-docs` | 3 | Responde a una búsqueda real de documentación |

- Arrancan a través de `scripts/mcp/launch.mjs`: versión fijada, perfil de navegador aislado,
  telemetría de Chrome DevTools desactivada y sandbox de Chrome activo salvo cuando el proceso es
  `root` en Linux (`docs/informes/evidencia/mcp-sandbox.md`).
- Con Claude Code de verdad: una sesión abierta en la raíz conectó los tres
  (`docs/informes/evidencia/claude-code-carga.json`).
- Solo `pmndrs-docs` está preaprobado. Las herramientas de navegador piden permiso la primera
  vez, a propósito: pueden abrir cualquier URL.

### 3.6 Agentes

Diez subagentes reales en `.claude/agents/`, cada uno con su manual, su skill precargada y sus
límites: `arquitecto-principal`, `director-creativo`, `ingeniero-3d`, `especialista-animacion`,
`ingeniero-frontend`, `ingeniero-backend`, `especialista-ciberseguridad`,
`ingeniero-rendimiento`, `ingeniero-qa` e `ingeniero-devops`. La sesión principal orquesta; el
arquitecto puede dirigir con `claude --agent arquitecto-principal`. Detalle: `docs/agentes.md`.

- **Verificado**: los diez agentes y las veinte skills aparecen en el arranque de una sesión de
  Claude Code 2.1.348 abierta en la raíz, y `claude plugin validate .claude --strict` pasa.
- **No verificado**: que cada agente haga bien su trabajo en un encargo real. Solo se ha
  comprobado que se registran.

## 4. Resultados reales de las pruebas

Todo se ejecutó después del último cambio de código. Cuando una cifra depende de que el
contenedor no tiene GPU, se dice.

### 4.1 Control de calidad de la demo

`npm run gate:ci` desde la raíz, 2026-12-16 11:51–11:56 UTC, código de salida 0. La tabla es la
de `apps/demo/test-results/quality-gate.md`, tal cual salió; los registros completos de cada
paso están copiados en `docs/informes/evidencia/demo-quality-gate.md`:

| Paso | Resultado | Duración | Última línea |
|---|---|---|---|
| Tipos (tsc) | ✅ pasa | 3 s | `✓ Types generated successfully` |
| Lint (eslint) | ✅ pasa | 4 s | |
| Pruebas unitarias | ✅ pasa | 1 s | |
| Compilación de producción | ✅ pasa | 5 s | `Wrote out/_headers (CSP allows 22 inline script hashes, no 'unsafe-inline' for scripts)` |
| Pruebas de navegador | ✅ pasa | 235 s | `76 passed (3.9m)` |
| Dependencias (npm audit) | ✅ pasa | 0 s | `found 0 vulnerabilities` |
| Auditoría de lanzamiento | ✅ pasa | 0 s | `PASS` |
| Lighthouse | ✅ pasa | 65 s | `WebGL ran on the software rasteriser: blocking time and performance score are not representative.` |

- **Pruebas unitarias**: 64 en 4 archivos (Vitest).
- **Pruebas de navegador**: 76 ejecuciones, 0 fallidas, 0 inestables, 0 omitidas. Son 27 pruebas
  en dos perfiles (escritorio y móvil emulado) y 22 de tamaños de pantalla solo en escritorio.
  Cubren: la escena dibuja geometría real y sigue al scroll; teclado y foco; modo sin WebGL, sin
  JavaScript, con movimiento reducido, con ahorro de datos y con scripts que fallan o tardan;
  enlaces; página 404; cabeceras de seguridad; accesibilidad con axe; que el objeto 3D no quede
  bajo el texto en 7 tamaños; que cada capítulo quepa en 8; historia estática en 6; y el giro
  del móvil.
- **Auditoría de lanzamiento**: 0 errores y **1 aviso que sigue abierto**: el JavaScript suma
  1601 KB sin comprimir, con un presupuesto de 900 KB (peso total del sitio, 2,41 MB en 4
  páginas). No se subió el presupuesto para taparlo.
- **Lighthouse**: el primer intento del perfil móvil falló (`NO_NAVSTART`, Lighthouse perdió la
  traza); el script lo repite una vez y el segundo intento terminó bien.

Los doce pasos del control de calidad que pediste, uno por uno:

| N.º | Paso | Cómo se comprobó | Resultado |
|---|---|---|---|
| 1 | Build | Paso «Compilación de producción» | Pasa |
| 2 | TypeScript | Paso «Tipos (tsc)», en modo estricto | Pasa |
| 3 | Lint | Paso «Lint (eslint)» | Pasa |
| 4 | Pruebas automatizadas | 64 unitarias y 76 de navegador | Pasan todas |
| 5 | Enlaces y navegación | Enlaces internos, página 404 y enlace de salto | Pasa |
| 6 | Responsive | Dos perfiles y 22 pruebas de tamaños de pantalla; sin scroll horizontal | Pasa |
| 7 | Accesibilidad | axe, teclado, tamaño de lo que se pulsa y contraste sobre la escena (4.3 y 4.6) | Pasa; lectores de pantalla sin verificar |
| 8 | Dependencias y seguridad | `npm audit`, CSP y cabeceras (4.4) | 0 vulnerabilidades |
| 9 | Rendimiento | Lighthouse y métricas de laboratorio (4.2) | Medido; sin GPU no es representativo |
| 10 | Errores de consola | Cada prueba de navegador falla si la página registra un error, un aviso o una petición fallida | Consola limpia |
| 11 | Escenas 3D | Las pruebas leen los contadores de la escena | Dibuja: 17 llamadas, 18 274 triángulos |
| 12 | Problemas pendientes | Sección 7 de este informe | Documentados |

### 4.2 Rendimiento medido

**Sin GPU: FPS, tiempo de bloqueo y puntuación de rendimiento no representan a un dispositivo
real.** Se dan porque son lo que se midió.

| Métrica | Objetivo | Móvil | Escritorio | Cómo se midió |
|---|---|---|---|---|
| LCP | ≤ 2,5 s | 754 ms | 209 ms | Lighthouse 13.8.0, en laboratorio |
| CLS | ≤ 0,1 | 0 | 0 | Lighthouse |
| INP | ≤ 200 ms | no medido | no medido | Necesita interacción real |
| FPS | 60 | 28,2 | 20,9 | `tests/e2e/vitals.spec.ts`, con WebGL por software |

| Lighthouse | Rendimiento | Accesibilidad | Buenas prácticas | SEO | Tiempo de bloqueo |
|---|---|---|---|---|---|
| Móvil | 68 | 100 | 100 | 100 | 14 224 ms |
| Escritorio | 70 | 100 | 100 | 100 | 1419 ms |
| Móvil sin WebGL (control) | 96 | 100 | 100 | 100 | 213 ms |

- La pasada de control, con WebGL desactivado, muestra que el tiempo de bloqueo lo pone el
  dibujo 3D por software, no el resto de la página. En una GPU real: sin verificar.
- Peso: JavaScript inicial, 200 kB con gzip en 10 archivos; código 3D, que se carga en
  diferido, 241 kB con gzip. Transferencia total en la carga: 543 kB con la escena y 328 kB sin
  ella.
- Escena: 17 llamadas de dibujo y 18 274 triángulos.

### 4.3 Accesibilidad

- **Automático**: axe sin infracciones en la historia (primer y último capítulo), en el resto de
  la página y en modo estático, en los dos perfiles; tamaño de lo que se pulsa (44 px los
  controles, 24 px los enlaces de texto); enlace de salto; foco que nunca cae en un capítulo
  oculto; carril de capítulos con teclado.
- **Sin WebGL, sin JavaScript y con movimiento reducido**: el contenido completo se lee
  (`tests/e2e/fallbacks.spec.ts`).
- **Contraste del texto sobre la escena**: axe no puede calcularlo cuando el fondo es un
  `<canvas>`, así que se midió sobre los píxeles (sección 4.6).
- **No comprobado**: lectores de pantalla, navegación por voz y zoom de texto del sistema.

### 4.4 Seguridad

- CSP estricta por hashes, sin `'unsafe-inline'` para scripts, más `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`,
  generadas en `out/_headers` y comprobadas por una prueba.
- `npm audit --omit=dev`: 0 vulnerabilidades.
- Ningún recurso de otro origen en tiempo de ejecución. Ningún secreto en el repositorio.
- Permisos de Claude Code del proyecto: 9 reglas de permitir, 21 de preguntar y 11 de denegar
  (lectura de `.env*` y claves, y la herramienta `browser_run_code_unsafe`).
- Las cabeceras están en el formato de archivo `_headers`: **sin verificar en un proveedor
  real**, porque nada se ha desplegado.

### 4.5 Entorno de Claude Code

| Comprobación | Resultado |
|---|---|
| `npm run env:check` | 0 errores y 0 avisos: 10 agentes, 20 skills, 4 reglas, 3 servidores MCP y todas las rutas, comandos y skills que cita la documentación |
| `npm run skills:verify` | 41 archivos de 5 fuentes coinciden con `skills.lock.json` |
| `claude plugin validate .claude --strict` | «Validation passed», código de salida 0 |
| `npm run mcp:test -- --deep` | 3 de 3 servidores pasan (12:23 UTC). `playwright` y `chrome-devtools` cargan la demo compilada y leen 17 llamadas de dibujo y 18 274 triángulos; `pmndrs-docs` responde a una búsqueda. Resultado guardado en `docs/informes/evidencia/mcp-smoke-test.json` |
| Sesión real de Claude Code 2.1.348 abierta en la raíz | 10 de 10 agentes, 20 de 20 skills y los 3 servidores MCP conectados (`docs/informes/evidencia/claude-code-carga.json`) |
| Sitio nuevo con `npm run new:site`, instalado y pasado por el control de calidad | Los 7 pasos pasan (12:16–12:20 UTC): 64 pruebas unitarias y 76 de navegador (`docs/informes/evidencia/nuevo-sitio-quality-gate.md`). El sitio de prueba se borró después |

### 4.6 Contraste del texto sobre la escena

Medido sobre los píxeles, con las herramientas y los límites descritos en
`docs/informes/evidencia/legibilidad-heroe.md`.

| Qué | Antes | Después |
|---|---|---|
| Demo, 12 tamaños × 14 puntos del scroll | 168 medidas, 32 por debajo del mínimo (lo peor, 1,01:1) | 168 medidas, ninguna por debajo (lo peor, 7,74:1) |
| Demo, otros 7 tamaños (63 medidas) y póster en lugar de la escena (90 medidas) | No se midió | Ninguna por debajo (lo peor, 7,96:1 y 7,69:1) |
| Demo, cabecera tras el scroll sobre blanco puro (peor caso) | 3,65:1 | 6,89:1 |
| Plantilla de Hermes, escena real | 3 de 9 por debajo en la primera medida | 145 medidas en 29 combinaciones de tamaño y modo, ninguna por debajo (mínimo, 5,34:1) |
| Plantilla de Hermes, lienzo en blanco puro (peor caso) | Menú a 3,27:1 y 3,16:1 tras el scroll | 117 medidas, ninguna por debajo (mínimo, 4,93:1) |
| Plantilla de Hermes, hero de fotogramas con fotogramas blancos | Menú a 1:1 | 24 medidas, ninguna por debajo (mínimo, 4,93:1) |

## 5. Errores encontrados y corregidos

`docs/errores-conocidos.md` recoge 42 fallos que ocurrieron de verdad durante el trabajo, cada
uno con su síntoma, su causa, el arreglo y la comprobación que se ejecutó.

| Área | Entradas |
|---|---|
| Compilación y tipos | 3 |
| Escena 3D | 6 |
| Animación y scroll | 3 |
| Estilos y accesibilidad | 9 |
| Pruebas | 5 |
| Herramientas y entorno | 10 |
| Plugin de Hermes | 6 |

Los que más cambiaron el resultado:

1. **El texto del héroe quedaba encima del objeto 3D** en tabletas apaisadas, ventanas casi
   cuadradas y móviles pequeños: 32 de 168 medidas por debajo del mínimo. Las pruebas solo
   miraban dos tamaños. Ahora la escena mide el sitio que deja el texto y encuadra el objeto en
   él (`docs/decisiones/0012-encuadre-desde-el-sitio-medido.md`).
2. **Texto cortado en pantallas bajas** (móvil en horizontal, zoom al 200 %), sin forma de
   desplazarse hasta él. Ahora esas pantallas muestran la historia como contenido normal
   (`docs/decisiones/0013-escenario-pequeno-en-modo-estatico.md`).
3. **Contenido oculto si la aplicación no arrancaba.** Un guardián lo muestra entero cuando un
   script falla o tarda (`docs/decisiones/0011-guardian-de-arranque.md`).
4. **Un paso de Lighthouse que fallaba y se daba por bueno.** Ahora un fallo es un fallo.
5. **La plantilla del plugin de Hermes** tenía los mismos tres problemas (contraste, texto
   cortado, textos ocultos sin JavaScript o con movimiento reducido) y dos más en el menú. Los
   seis están corregidos y medidos.

Lo que sigue abierto está en la sección 7.

## 6. Plugin para Hermes Agent

Carpeta `hermes/`. Es un plugin nativo de Hermes: se instala en el servidor donde corre tu
agente (Hostinger) y no depende de Claude Code.

| Parte | Contenido |
|---|---|
| Herramientas | `web_studio_scaffold` (crea el proyecto), `web_studio_extract_frames` (vídeo → secuencia de fotogramas), `web_studio_audit` (auditoría de la carpeta compilada, sin red) |
| Skills (en inglés) | `pro-website-builder`, `cinematic-scroll-hero`, `threejs-3d-website`, `website-launch-qa` |
| Comando | `/webstudio` |
| Plantilla de sitio | Vite, GSAP, Lenis y three.js, con tres tipos de hero: `three` (3D en tiempo real), `scrub` (fotogramas gobernados por el scroll) y `static` |

### Qué se probó

| Prueba | Resultado |
|---|---|
| `python3 -m pytest tests -q` en `hermes/` | 21 pruebas, todas pasan |
| `bash install.sh` sobre una instalación temporal de Hermes (commit `48afea7`, versión `2026.9.24`, Python 3.14.6) | Código de salida 0. `hermes plugins list` muestra `web-studio`, activado, versión 1.0.0; la copia instalada es idéntica a la del repositorio y la anterior quedó guardada en `plugins-backup/` |
| `hermes plugins validate ./web-studio` | 15 comprobaciones correctas, «Validation passed» |
| `hermes plugins doctor ./web-studio` | «OK: runtime discovery, manifest parsing, import, and registration passed»; 3 herramientas registradas |
| `hermes/tests/hero-behaviour.mjs` sobre los tres tipos de hero, con el sitio compilado (giro del móvil, ventana baja, movimiento reducido, sin JavaScript, sin WebGL, scripts bloqueados) | 15 comprobaciones del hero `three`, 5 del `scrub` (con el dibujo de relleno y, otra vez, con fotogramas) y 6 del `static`: todas pasan, con la consola limpia salvo el aviso conocido del dibujo por software |
| `hermes/tests/hero-contrast.mjs`: contraste del texto del hero sobre los píxeles | 286 medidas entre la escena real y los dos peores casos sintéticos, ninguna por debajo del mínimo (sección 4.6) |

Las dos últimas son herramientas de desarrollo del repositorio: se lanzan a mano sobre un sitio
creado con la plantilla y compilado, y no forman parte del plugin ni de sus pruebas con pytest.
Cómo usarlas: `hermes/README.md`.

### Qué no se probó

- **En tu servidor de Hostinger**: la sesión no tiene acceso. La instalación de Hermes usada
  aquí era temporal y se pierde con el contenedor.
- **Con un modelo real**: no se ha pedido a Hermes que construya un sitio usando las skills. Se
  comprobó que el plugin carga, que registra sus tres herramientas y que estas funcionan cuando
  se las llama desde las pruebas.
- **`web_studio_extract_frames` con un vídeo generado por IA**: se probó con un vídeo sintético
  creado con ffmpeg.
- La orden `hermes` intentó contactar con `hermes-agent.nousresearch.com` y la red de la sesión
  lo rechazó. No se esquivó; la validación y el diagnóstico del plugin no lo necesitan.

### Cómo instalarlo

Dos caminos, descritos en `hermes/README.md`:

1. Con el proyecto en un repositorio de GitHub: `hermes plugins install` apuntando a la carpeta
   `hermes/web-studio` del repositorio, con `--enable`.
2. Copiando la carpeta `hermes/` al servidor y ejecutando `bash install.sh`, que guarda una copia
   de la versión anterior si la había.

Después: reiniciar Hermes, comprobar con `hermes plugins list` y escribir `/webstudio`. El
servidor necesita Node.js 20 o posterior y, para el hero de fotogramas, ffmpeg.

## 7. Riesgos y limitaciones

### No verificado

| Qué | Por qué |
|---|---|
| El contenido del vídeo que indicaste y de los otros tres | No se pudieron ver ni transcribir desde esta sesión (sección 2.1) |
| Rendimiento en un dispositivo real: FPS, tiempo de bloqueo, puntuación de Lighthouse | El contenedor no tiene GPU: WebGL se dibuja por software. Las cifras de la sección 4.2 no representan a un equipo real |
| INP | Necesita interacción real de usuarios o un dispositivo; no se ha medido |
| Safari, Firefox y navegadores móviles reales | Solo se probó Chromium, en escritorio y con un perfil de móvil emulado |
| Lectores de pantalla | Solo comprobaciones automáticas (axe) y de teclado |
| Los diez agentes en un encargo real | Se comprobó que Claude Code los registra, no la calidad de su trabajo |
| El diálogo de confianza de Claude Code en uso interactivo | La carga se probó con una sesión no interactiva |
| El plugin en tu Hermes de Hostinger y con un modelo real | Esta sesión no llega a ese servidor. Se probó en una instalación temporal y sin modelo |
| Despliegue, CI, backend | Nada se ha desplegado; la plantilla de CI no se ha ejecutado nunca; los procedimientos de backend y de despliegue están escritos pero no ejercitados |
| Conector de Figma, Higgsfield | No se llamó a ninguno (cupo y créditos tuyos) |
| Lo que hay en la carpeta de plugins de Claude Code del Mac y en la otra cuenta del Mac | El modo de permisos de la sesión bloqueó esas dos lecturas y no se insistió |

### Limitaciones conocidas

- **Peso del JavaScript.** La auditoría de lanzamiento avisa: el sitio completo lleva más
  JavaScript del presupuesto (sección 4.1). El código 3D se carga en diferido y no bloquea el
  primer render, pero el aviso sigue abierto.
- **Contraste sobre la escena.** Se midió con WebGL por software, con la paleta y los textos de
  ejemplo, y no forma parte del control de calidad automático: hay que lanzarlo a mano después
  de tocar el encuadre, los colores o el texto del héroe (`docs/pruebas.md`). Paletas claras y
  secuencias de fotogramas reales: sin medir.
- **Partículas de la demo.** Un destello que pase muy cerca de la cámara puede bajar el
  contraste del borde de una línea durante un instante. Es una estimación por cálculo, no una
  medida (`docs/informes/evidencia/legibilidad-heroe.md`).
- **Pantallas pequeñas.** Con el móvil en horizontal, con mucho zoom o cuando un texto no cabe,
  el héroe se muestra como contenido normal, sin recorrido 3D. Es intencionado (ADR-0013). Los
  límites están calibrados con los textos y la tipografía de la demo: con otros hay que volver a
  medir, y las pruebas lo avisan.
- **Avisos de licencia en el código compilado.** El JavaScript compilado de la demo y el de la
  plantilla de Hermes no conservan los comentarios con el aviso de copyright de las bibliotecas
  (GSAP, three.js, React y las demás): los minificadores los quitan. Las licencias MIT piden
  conservarlos y la de GSAP prohíbe quitarlos. Es lo habitual en un sitio empaquetado, pero no
  se ha resuelto aquí: antes de publicar un sitio comercial hay que decidir si se añade un
  archivo de avisos de terceros (`docs/componentes-terceros.md`).
- **Licencias.** La de GSAP no es MIT; su texto se leyó y está resumido en
  `docs/componentes-terceros.md`, pero no las condiciones de servicio de Webflow, a las que se
  remite. Ese resumen no es asesoramiento legal. El código propio no lleva archivo de licencia:
  es una decisión tuya. Las skills del plugin de Hermes declaran MIT porque su formato exige ese
  campo; si eliges otra, hay que cambiarlo ahí y en `hermes/README.md`. No se copió material de
  repositorios sin licencia clara.
- **Idiomas.** Las skills de Claude Code están en español; las del plugin de Hermes, en inglés.
- **Seguridad del entorno de pruebas.** En este contenedor los procesos corren como `root` y
  los navegadores de los servidores MCP arrancan sin sandbox
  (`docs/informes/evidencia/mcp-sandbox.md`). En un equipo normal el sandbox queda activo.
- **Permisos.** Hasta que aceptes el diálogo de confianza al abrir la carpeta, Claude Code
  ignora las reglas de permisos del proyecto y deja los servidores MCP pendientes de aprobar.
- **El contenedor es efímero.** Lo que no se descargue o se suba a un repositorio se pierde.

## 8. Cambios hechos fuera del repositorio

| Cambio | Dónde | Quién lo autorizó |
|---|---|---|
| Cuatro hosts añadidos a la lista de red: `www.youtube.com`, `mcp.context7.com`, `docs.pmnd.rs` y `gsap.com` | Tu entorno en la nube por defecto | Tú, en cada aviso |
| Sesión limitada a tus dispositivos de confianza | Esta sesión | Consecuencia de conectar el Mac, que aceptaste |
| Diálogo de instalación de las herramientas de Xcode abierto | Tu Mac | Nadie: efecto no previsto de ejecutar `git --version` en una lectura. No se aceptó nada desde aquí; puedes cancelarlo |
| Una llamada de prueba a Claude Code (unos 0,07 USD estimados de uso de tu plan, sin excedente) | Tu cuenta | Nadie: se esperaba que fallara por falta de credenciales |
| Proyecto subido a la rama principal de un repositorio privado de GitHub | Tu cuenta de GitHub | Tú: creaste el repositorio y pediste subirlo, sin pull request |

No se ha instalado nada en `~/.claude` de ningún equipo, no se ha escrito en las carpetas que
comparte tu Mac (son de otros proyectos), no se ha abierto ningún pull request, no se ha
activado la integración continua y no se ha desplegado nada. El Mac se desconectó a las 07:32
UTC y no se volvió a usar.

## 9. Próximos pasos

Por orden. Los que cambian algo fuera de este proyecto necesitan que tú los decidas.

1. **El proyecto ya está guardado** en tu repositorio privado de GitHub. El contenedor de esta
   sesión se recicla; el repositorio, no. Lo que se haga después se sube con un commit nuevo.
2. **Abrirlo con Claude Code** en la raíz del repositorio y aceptar el diálogo de confianza. Hasta
   entonces Claude Code ignora los permisos del proyecto y deja los servidores MCP pendientes.
3. **Instalar el plugin en Hermes** (tu servidor de Hostinger) con `hermes/install.sh` o con
   `hermes plugins install`, reiniciar Hermes y probar `/webstudio`. Pasos en `hermes/README.md`.
   Como el repositorio es privado, la instalación directa desde GitHub necesita una credencial
   de GitHub guardada en el servidor: eso no se ha probado. Copiar la carpeta y ejecutar
   `install.sh` no depende de ello.
4. **Medir en un dispositivo real**: `npm run gate:full` en un equipo con GPU, INP con uso real,
   Safari y Firefox, y un lector de pantalla. Son las cuatro cosas que aquí no se pueden medir.
5. **Ejercitar los agentes con un encargo real**, por ejemplo un sitio para una marca concreta
   con `npm run new:site`, siguiendo el protocolo de ocho fases.
6. **Antes de publicar un sitio**: decidir qué se hace con los avisos de licencia de terceros
   (sección 7), elegir una licencia para el código propio, definir `NEXT_PUBLIC_SITE_URL`,
   sustituir el contenido ficticio y decidir el proveedor. El despliegue solo se hace cuando lo
   pidas.
7. **Si quieres trabajar en el Mac**: instalar Node.js 22 o posterior, Git (las herramientas de
   Xcode) y Claude Code. Hoy no tiene ninguna de las tres.
8. **Opcionales, con tus cuentas**: Higgsfield para generar vídeo de hero, el servidor MCP de
   GitHub o el de Figma. Cada uno está descrito, sin instalar, en `docs/mcp.md`.
9. **Decidir sobre el peso del JavaScript**: el aviso de la sección 4 sigue abierto.

## 10. Fuentes

- Repositorios y documentación oficiales de cada componente: las tablas de
  `docs/componentes-terceros.md` y `docs/mcp.md` llevan el enlace, el autor, la licencia y el
  commit de lo que se adoptó, y el motivo de lo que se descartó. Cada repositorio se clonó y se
  leyó antes de decidir.
- Next.js: la documentación que acompaña a la versión instalada, en
  `apps/demo/node_modules/next/dist/docs/`.
- Hermes Agent: `https://github.com/NousResearch/hermes-agent`, commit `48afea7bdd89`.
- Criterios de accesibilidad: WCAG 2.2, criterio 1.4.3 (contraste mínimo).
- Licencia de GSAP: `https://gsap.com/standard-license`, leída el 2026-12-16.
- Vídeos: los enlaces de la sección 2.1. Ninguno se ha visto.
