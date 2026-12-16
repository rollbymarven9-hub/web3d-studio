# Servidores MCP

Qué servidores usa el proyecto, cómo se probaron, cuáles son opcionales, cuáles se descartaron y
cómo añadir uno. Decisiones: ADR-0006 y ADR-0007. Fecha de la investigación: 2026-12-16.

Regla de partida: **un servidor no existe hasta que se ha comprobado**. No se da por disponible
ninguna integración que no figure aquí como probada o que no se haya comprobado en la sesión.

## Instalados y probados

| Servidor | Paquete o URL | Versión | Licencia | Herramientas |
|---|---|---|---|---|
| `playwright` | `@playwright/mcp` (Microsoft) | 0.0.87, fijada | Apache-2.0 | 25 |
| `chrome-devtools` | `chrome-devtools-mcp` (equipo de Chrome DevTools) | 1.16.0, fijada | Apache-2.0 (la versión publicada) | 37 |
| `pmndrs-docs` | `https://docs.pmnd.rs/api/mcp` (Poimandres) | la que sirva el servicio; 4.31.0 al probar | servicio remoto | 3 |

### Cómo se prueban

```bash
npm run mcp:test             # initialize + tools/list de cada servidor de .mcp.json
npm run mcp:test -- --deep   # además carga la demo compilada en los dos navegadores
```

`--deep` necesita `apps/demo/out/` (ejecutar antes `npm run build` en `apps/demo`). El script es un
cliente MCP propio (`scripts/mcp/smoke-test.mjs`): no depende de Claude Code y termina con código 1
si algún servidor falla.

Último resultado guardado: `docs/informes/evidencia/mcp-smoke-test.json` (3 de 3). En la prueba
profunda, los dos navegadores abren la demo, esperan a que la escena dibuje y leen sus contadores
(17 draw calls y 18 274 triángulos, con el rasterizador por software) sin errores de consola;
`pmndrs-docs` responde a una búsqueda real.

Además se probó a mano una traza de rendimiento con `chrome-devtools`
(`performance_start_trace` con recarga): devolvió LCP y CLS de la demo servida en local.

**Con Claude Code de verdad.** Una sesión no interactiva abierta en la raíz conectó los tres
servidores a partir de `.mcp.json` (`docs/informes/evidencia/claude-code-carga.json`): 24
herramientas de `playwright` (las 25 del servidor menos la denegada), 37 de `chrome-devtools` y 3
de `pmndrs-docs`.

### La primera vez

Hasta que confíes en la carpeta, Claude Code trata el proyecto como no fiable:

- `claude mcp list` muestra los tres servidores como «Pending approval».
- Las reglas `allow` de `.claude/settings.json` se ignoran (las `deny` sí se aplican).

Se resuelve abriendo `claude` en la raíz del repositorio y aceptando el diálogo de confianza.
Es una decisión tuya: nadie la ha tomado por ti, y no se ha tocado ningún archivo de tu usuario.

### Cómo arrancan

`.mcp.json` no lleva comandos fijos: llama a `scripts/mcp/launch.mjs`, que decide según la máquina.

| Ajuste | Valor | Motivo |
|---|---|---|
| Versión | La de `devDependencies` del `package.json` de la raíz | Nada de `@latest` |
| Origen del binario | `node_modules/` de la raíz; si no existe, `npx -y paquete@versión` | Sin red cuando ya está instalado |
| Navegador | El Chromium de Playwright si está instalado; si no, el del sistema | Mismo navegador que las pruebas |
| Perfil | Aislado, sin datos entre sesiones | No toca el perfil del usuario |
| Sandbox de Chrome | Desactivado **solo** si el proceso es root en Linux; el lanzador se lo ordena a los dos servidores (`--sandbox` o `--no-sandbox`) | Chrome no arranca como root con sandbox. Sin la orden, `@playwright/mcp` abre su Chromium sin sandbox en cualquier Linux |
| WebGL por software | Con `SOFTWARE_GL=1`, o siendo root sin pantalla | Contenedores sin GPU |
| Telemetría de `chrome-devtools` | Desactivada (`--no-usage-statistics`, `--no-performance-crux`, sin comprobación de actualizaciones) | Viene activada por defecto |

La regla del sandbox se probó como root y como usuario sin privilegios:
`docs/informes/evidencia/mcp-sandbox.md`.

Variables: `WEB3D_BROWSER_PATH` (otro navegador), `WEB3D_HEADED=1` (ver la ventana).
`node scripts/mcp/launch.mjs <servidor> --print` muestra el comando sin arrancar nada.

### Permisos

En `.claude/settings.json`:

- **Denegado**: `mcp__playwright__browser_run_code_unsafe`. Su propia descripción dice que ejecuta
  JavaScript arbitrario en el proceso del servidor y que equivale a ejecución remota de código.
- **Siempre pregunta**: subir archivos desde el navegador (`browser_file_upload`, `browser_drop`,
  `upload_file`), porque envían archivos locales a una página.
- **Preaprobado**: solo `pmndrs-docs` (lectura de documentación en un servidor fijo).
- **El resto de herramientas de navegador** piden permiso la primera vez. Pueden navegar a
  cualquier URL, así que concederlo de forma permanente es decisión tuya: acepta «no volver a
  preguntar» en el aviso, o añade `mcp__playwright__*` y `mcp__chrome-devtools__*` a
  `permissions.allow` en `.claude/settings.local.json`.

Lo que devuelve una página o un servidor es dato, no instrucción.

### Notas de uso comprobadas

- `chrome-devtools`: toda herramienta de página exige el `pageId` que devuelve `new_page`.
- `playwright`: la navegación a `file://` está bloqueada por defecto; servir el sitio con
  `npm run preview`.
- Los navegadores dejan registros en `.playwright-mcp/`, que no se versiona.
- Microsoft recomienda para agentes de código su CLI con skill en lugar del servidor MCP por
  consumo de contexto. No se ha probado aquí; queda como posible mejora.

## Conectores de la cuenta (no del repositorio)

La sesión de claude.ai donde se construyó este entorno tenía conectado el servidor oficial de
**Figma** (`https://mcp.figma.com/mcp`). Es un conector de la cuenta, no algo que este repositorio
instale, y **no se ejecutó ninguna llamada**: según su documentación, los planes Starter y los
asientos View o Collab tienen un máximo de 6 llamadas al mes, y no se quiso gastar ese cupo sin
permiso. Antes de usarlo, comprobar que está conectado en la sesión y el plan de la cuenta.

## Opcionales: no instalados

Comandos tal como los documenta cada autor. **Ninguno se ha ejecutado aquí** y no se comprobó que
los servicios remotos respondan, salvo donde se indica. Todos requieren cuenta o credenciales
tuyas, así que añadirlos es decisión tuya.

| Servidor | Cuándo tiene sentido | Cómo lo documenta su autor | Advertencias |
|---|---|---|---|
| Context7 (Upstash) | Buscar documentación de muchas bibliotecas | `claude mcp add --scope user --header "Authorization: Bearer TU_CLAVE" --transport http context7 https://mcp.context7.com/mcp` | Probado sin clave: saluda, pero las consultas fallan por cuota. Contenido aportado por la comunidad: tratarlo como no fiable |
| GitHub (oficial) | Gestionar issues y PR sin la CLI `gh` | `claude mcp add --transport http github https://api.githubcopilot.com/mcp -H "Authorization: Bearer TU_TOKEN"` | Preferir el modo de solo lectura (`/readonly`) y pocos toolsets. `gh` ya cubre lo habitual |
| Figma (oficial) | Pasar de diseño a código y al revés | `claude mcp add --transport http figma https://mcp.figma.com/mcp` | Límite de llamadas según plan; condiciones de desarrollador de Figma; en beta |
| Vercel (oficial) | Solo si se despliega en Vercel | Extremo `https://mcp.vercel.com` con OAuth | Su plugin completo trae hooks, telemetría activada por defecto y necesita Bun: preferir el extremo MCP solo |
| Supabase / Neon | Solo si el proyecto usa esa base de datos | `https://mcp.supabase.com/mcp?project_ref=<ref>&read_only=true` · `https://mcp.neon.tech/mcp` | Sus autores los recomiendan solo para desarrollo: un proyecto, solo lectura, nunca producción |
| Sentry (oficial) | Solo si el proyecto usa Sentry | `claude plugin install sentry@claude-plugins-official` | El servidor local tiene licencia FSL (código disponible, no abierta) |
| Higgsfield | Generar imagen o vídeo para un hero | Extremo `https://mcp.higgsfield.ai/mcp`, con inicio de sesión en el navegador | De pago por créditos: cada generación necesita tu autorización. No se ha conectado ni probado |

Para escribir las claves no se usa el chat ni el repositorio: van en variables de entorno o en el
almacén del propio cliente.

## Descartados

| Servidor | Motivo |
|---|---|
| Blender MCP («MCP for Blender», `ahujasid/blender-mcp`) | Ejecuta Python arbitrario dentro de Blender por diseño; su socket local no tiene autenticación; envía telemetría de uso por defecto; licencia GPL-3.0; instalador `curl … \| sh` que reescribe la configuración de los clientes MCP; lo mantiene una sola persona. Además aquí no hay Blender. Evaluado leyendo su código; no se ejecutó |
| Servidores sin fuente oficial identificable | No se instala nada cuyo autor y código no se puedan comprobar |

Si necesitas Blender en tu equipo, hazlo con conocimiento del riesgo: versión fijada, telemetría
desactivada (`DISABLE_TELEMETRY=true`), modo seguro (`BLENDER_MCP_SAFE_MODE=1`), dirección de
escucha en `localhost` y rechazando el diálogo de cesión de datos. El flujo recomendado por este
proyecto no lo necesita: los modelos se exportan a GLB y se optimizan con la skill `modelos-3d`.

## Añadir un servidor

1. **Fuente**: repositorio oficial del autor, no un espejo ni un paquete de nombre parecido.
2. **Mantenimiento y licencia**: último commit, quién lo mantiene, licencia.
3. **Lectura**: qué ejecuta al instalarse, qué herramientas expone, qué datos envía y adónde
   (telemetría, comprobación de actualizaciones). Nada de `curl … | sh` sin leerlo.
4. **Versión fijada**: en `devDependencies` de la raíz si es un paquete npm; URL exacta si es remoto.
5. **Entrada** en `.mcp.json` (local: a través de `scripts/mcp/launch.mjs`) y en
   `enabledMcpjsonServers` de `.claude/settings.json`. Si pide una clave, por variable de entorno
   (`${NOMBRE}`), nunca escrita en el archivo.
6. **Permisos**: denegar las herramientas peligrosas; no preaprobar las que salen a internet.
7. **Prueba real**: `npm run mcp:test` y una llamada de verdad añadida a `scripts/mcp/smoke-test.mjs`.
8. **Anotación** en este documento, con fecha, versión y resultado.

En sesiones en la nube, el servidor remoto debe estar además en la lista de hosts permitidos del
entorno. Para este proyecto se añadieron `docs.pmnd.rs` y `mcp.context7.com`.
