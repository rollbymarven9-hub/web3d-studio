# Componentes de terceros

Inventario de todo lo que no se ha escrito en este proyecto: qué se adoptó, qué se dejó como
opcional, qué se descartó y por qué. Investigación del 2026-12-16: cada repositorio se clonó y se
leyó antes de decidir; los datos de versión y licencia son los observados ese día.

Criterios aplicados a cada candidato: (1) existe y su fuente es la oficial, (2) quién lo mantiene
y con qué actividad, (3) licencia, (4) qué contiene y qué ejecuta, (5) si duplica algo que ya hay,
(6) prueba real después de instalar.

## 1. Adoptado como referencia fijada

Guardado sin modificar en `.claude/references/`, con commit y SHA-256 por archivo en
`skills.lock.json` (ADR-0005). Verificación: `npm run skills:verify`.

| Fuente | Autor | Licencia | Commit fijado | Qué se incluye |
|---|---|---|---|---|
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | Comunidad (seudónimo) | MIT | `0e181866` | 13 skills de three.js: fundamentos, geometría, materiales, luces, texturas, animación, cargadores, shaders, posprocesado, interacción, rendimiento, flujo de assets, R3F |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | GreenSock (oficial) | MIT | `aed9cfd3` | 7 skills de GSAP: núcleo, timeline, ScrollTrigger, plugins, utilidades, React, rendimiento |
| [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) | Addy Osmani | MIT | `afa8da94` | Rendimiento, Core Web Vitals, accesibilidad, SEO y buenas prácticas, con sus guías de referencia |
| [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Anthropic (oficial) | Apache-2.0 | `2495147d` | Skill `frontend-design` |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | three.js (oficial) | MIT | `4cd6a895` | `docs/llms.txt`: guía oficial para modelos de lenguaje |

Advertencias conocidas:

- **Las skills de GSAP empujan hacia GSAP** («recomienda GSAP» cuando no se nombra biblioteca). Es
  orientación comercial del autor, no una instrucción para este proyecto.
- **`docs/llms.txt` de three.js describe la versión 0.187**, y aquí `three` está fijado en 0.182.0
  (ADR-0001): puede citar APIs que no existen en la versión instalada.
- El mantenedor de `threejs-skills` es un seudónimo; se comprobó el contenido, no la identidad.
- No se incluyó `web-quality-audit` ni su script de shell, ni `gsap-frameworks` (Vue y Svelte):
  algunos enlaces «ver también» de las referencias apuntan a esos archivos y no resuelven.
- Se buscó en los 41 archivos texto que intentara dirigir al agente (ejecutar algo, ignorar
  instrucciones, enviar datos): no se encontró nada más allá de lo anterior.

## 2. Adoptado como herramienta

| Componente | Versión | Licencia | Uso | Prueba |
|---|---|---|---|---|
| `@playwright/mcp` | 0.0.87 | Apache-2.0 | Servidor MCP de navegador | `npm run mcp:test -- --deep` |
| `chrome-devtools-mcp` | 1.16.0 | Apache-2.0 | Servidor MCP de DevTools | `npm run mcp:test -- --deep` |
| Documentación de pmndrs (`docs.pmnd.rs/api/mcp`) | servicio remoto | — | Consulta de R3F y Drei | `npm run mcp:test -- --deep` |
| `@gltf-transform/cli` | 4.5.1 (probada con `npx`, no instalada en el repositorio) | MIT | Inspeccionar, optimizar y validar GLB | Probado con un GLB generado: 1,16 MB → 149 KB (meshopt) y 83 KB (Draco) |

Detalle de los servidores MCP: `docs/mcp.md`.

## 3. Dependencias de la app de referencia

Versiones exactas en `apps/demo/package.json` y su lockfile. `npm audit --omit=dev`: 0
vulnerabilidades en la última ejecución del control de calidad.

| Paquete | Para qué | Licencia | Nota |
|---|---|---|---|
| `next`, `react`, `react-dom` | Framework y render | MIT | Export estático (ADR-0002) |
| `three`, `@types/three` | Motor 3D | MIT | Fijado en 0.182.0 (ADR-0001) |
| `@react-three/fiber`, `@react-three/drei` | three.js declarativo y utilidades | MIT | De Drei solo se usa lo imprescindible (ADR-0003) |
| `gsap`, `@gsap/react` | Animación y scroll | «Standard "No Charge" GSAP License», de Webflow (<https://gsap.com/standard-license>) | **No es MIT.** Leída el 2026-12-16: permite usarlo sin coste en sitios web, también comerciales. Resumen debajo |
| `lenis` | Scroll suave | MIT | |
| `tailwindcss`, `@tailwindcss/turbopack` | Estilos | MIT | |
| `typescript`, `eslint`, `eslint-config-next` | Tipos y lint | Apache-2.0 / MIT | Solo desarrollo |
| `vitest` | Pruebas unitarias | MIT | Solo desarrollo |
| `@playwright/test`, `playwright-core` | Pruebas de navegador | Apache-2.0 | Versión exacta (ADR-0009) |
| `@axe-core/playwright` | Accesibilidad automatizada | MPL-2.0 | Solo desarrollo |
| Fraunces, Hanken Grotesk | Tipografías autoalojadas | SIL OFL 1.1 | `apps/demo/src/app/fonts/README.md` |

Las licencias de esta tabla son las declaradas por cada paquete; salvo la de las tipografías y la
de GSAP, cuyo texto se leyó, no se ha hecho una auditoría legal. Antes de publicar un sitio
comercial, revisarlas.

### La licencia de GSAP, leída

Texto leído el 2026-12-16 en <https://gsap.com/standard-license>, con entrada en vigor el 30 de
abril de 2025 y última modificación el 30 de mayo de 2025. El paquete y su repositorio oficial no
la incluyen: solo enlazan a esa página. Lo que sigue resume el texto; **no es asesoramiento
legal**.

- **Quién la concede:** Webflow. La licencia dice que la propiedad intelectual de GSAP es suya.
- **Uso permitido:** «the implementation and/or use of GSAP Products on any website, web
  application, or digital interface by any person or entity». Las preguntas frecuentes de la
  misma página confirman el uso comercial sin coste, incluidos los plugins que antes eran de
  pago (cita SplitText y MorphSVG).
- **Uso prohibido sin permiso escrito:** usar GSAP en herramientas que permitan construir
  animaciones visuales sin código y que compitan con el constructor visual de animaciones de
  Webflow. Un sitio web que usa GSAP entra en la definición de uso permitido. Las preguntas
  frecuentes añaden que el código de GSAP generado por herramientas de IA no es un uso
  prohibido, y que ante la duda se les consulte.
- **Otras restricciones:** no hacer ingeniería inversa para crear productos competidores y no
  quitar ni alterar los avisos de propiedad ni la marca de GSAP.
- **Cambios y fin:** Webflow puede modificar la licencia; quien no acepte el cambio puede seguir
  con las versiones anteriores de GSAP bajo los términos anteriores. Puede revocarla si se
  incumple.
- **Sin leer:** las condiciones de servicio de Webflow, a las que la licencia se remite.

### Avisos de licencia en el JavaScript compilado

Comprobado el 2026-12-16: el JavaScript compilado de la demo (`out/_next/static/chunks/`) y el de
un sitio creado con la plantilla de Hermes no conservan los comentarios de cabecera con el aviso
de copyright de sus bibliotecas (GSAP, three.js, React y las demás). Los eliminan los
minificadores de Next.js y de Vite con su configuración por defecto.

Las licencias MIT piden conservar el aviso de copyright en las copias, y la de GSAP prohíbe
quitar sus avisos. Es la situación habitual de un sitio empaquetado, pero **aquí no se ha
resuelto**: antes de publicar un sitio comercial hay que decidir si se le añade un archivo de
avisos de terceros o se configura el empaquetador para conservarlos. Es decisión del dueño del
sitio.

## 4. Opcional: no instalado

Válido, pero solo aporta en una situación concreta. Instalarlo es decisión del usuario.

| Componente | Cuándo | Por qué no por defecto |
|---|---|---|
| `vercel-labs/agent-skills` (React, composición, guías de diseño) | Proyectos React grandes | **Sin archivo de licencia** (solo lo dice el README): no se copia material sin licencia clara |
| `EnzeD/r3f-skills` | Trabajo intenso con R3F | **Sin archivo de licencia**. Se cubre con la skill propia `escena-3d`, la referencia de three.js y el servidor `pmndrs-docs` |
| Plugin oficial de pmndrs | Si se quieren sus dos skills | Se usa solo su servidor de documentación, que es lo que aporta |
| Skill `playwright-cli` (Microsoft) | Alternativa al servidor MCP con menos consumo de contexto | Requiere una instalación global de npm; no se probó |
| Skills de `chrome-devtools-mcp` | Guías de depuración con DevTools | Se cubren con las skills propias de rendimiento y depuración |
| Plugins oficiales `code-review`, `pr-review-toolkit`, `feature-dev` | Flujos de revisión más elaborados | Duplican las revisiones integradas de Claude Code (`/code-review`, `/security-review`) |
| Plugin oficial `security-guidance` | Vigilancia continua de seguridad | Añade hooks en cada turno y un entorno Python propio |
| Skills y servidor de Figma | Con asiento Dev o Full de Figma | Dependen del plan; ver `docs/mcp.md` |
| `GoogleChrome/modern-web-guidance` | Guías web de Google | Se declara obligatorio para toda tarea web, ejecuta `npx …@latest` cada vez y envía las búsquedas con telemetría por defecto |
| Motion (biblioteca de animación) | Transiciones ligadas al ciclo de vida de componentes | Una sola biblioteca de animación (ADR-0008) |
| Context7, GitHub, Vercel, Supabase, Neon, Sentry, Higgsfield (servidores MCP) | Según el proyecto | Requieren cuenta o credenciales; ver `docs/mcp.md` |

## 5. Descartado

| Componente | Motivo |
|---|---|
| Blender MCP («MCP for Blender») | Ejecución de Python arbitrario, socket sin autenticación, telemetría por defecto, GPL-3.0, instalador `curl … \| sh`. Detalle en `docs/mcp.md` |
| `majidmanzarpour/threejs-game-skills` | Orientado a videojuegos; usa por su cuenta APIs de generación de pago cuando encuentra claves; instalador global con borrados |
| `scottstts/Threejs-Awesome-Graphics-Agent-Skills` | Mezcla de licencias (MIT y GPL-3.0) y 83 MB de assets; solo serviría escogiendo piezas sueltas |
| `cesartevisual/threejs-skills` | Skills muy breves que se solapan con la referencia elegida |
| Marketplace `anthropics/claude-code` | Ya solo redirige a `claude-plugins-official` |
| `anthropics/skills` como marketplace | Casi todo son skills de documentos y demostración; la relevante ya está adoptada |
| Servicios de transcripción de YouTube de terceros | No se envían datos del usuario a intermediarios desconocidos |

## 6. Actualizar

| Qué | Cómo | Después |
|---|---|---|
| Referencias de terceros | Cambiar el commit en `skills.lock.json`, `npm run skills:sync -- --update` y **leer lo que cambió** | `npm run skills:verify` |
| Servidores MCP | Cambiar la versión en el `package.json` de la raíz y `npm install` | `npm run mcp:test -- --deep` |
| Dependencias de una app | `npm outdated`, subir de una en una, leer las notas de versión | `npm run gate` |
| `three` | Solo cuando se cumpla la condición del ADR-0001 | `npm run gate:full` |

Un material de terceros nuevo pasa por los seis criterios del principio y se anota aquí.
