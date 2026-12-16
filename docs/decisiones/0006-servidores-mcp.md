# ADR-0006 — Servidores MCP fijados, con lanzador propio y permisos conservadores

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Un servidor MCP es código que se ejecuta con los permisos del usuario. El mismo repositorio se abre
en contenedores (usuario root, sin Chrome del sistema, sin GPU) y en equipos de escritorio.

## Decisión
- `.mcp.json` declara tres servidores: `playwright` y `chrome-devtools` (locales, versión exacta
  en el `package.json` de la raíz) y `pmndrs-docs` (remoto, solo lectura).
- Los locales arrancan con `scripts/mcp/launch.mjs`, que decide según la máquina: perfil aislado,
  sin telemetría ni envío de URL a CrUX, navegador de Playwright si existe, y sandbox de Chrome
  desactivado **solo** cuando el proceso es root en Linux.
- `.claude/settings.json` deniega `mcp__playwright__browser_run_code_unsafe`, pide confirmación
  para subir archivos desde el navegador y preaprueba únicamente `pmndrs-docs`.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| `npx -y paquete@latest` en `.mcp.json` | Ejecuta la versión que haya ese día, sin revisión |
| Comando fijo con `--no-sandbox` | Desactivaría el sandbox también en el escritorio del usuario |
| Preaprobar todas las herramientas de navegador | Pueden navegar a cualquier URL; esa decisión es del usuario |

## Consecuencias
La primera vez que un agente use una herramienta de navegador, Claude Code pedirá permiso; el
usuario puede concederlo de forma permanente. Subir de versión un servidor es cambiar el número en
`package.json`, ejecutar `npm install` y repetir `npm run mcp:test -- --deep`.

## Evidencia
`docs/informes/evidencia/mcp-smoke-test.json`: los tres servidores responden a `initialize` y
`tools/list`, y los dos navegadores cargan la demo y leen los contadores de la escena. La
descripción que da el propio servidor de `browser_run_code_unsafe` es «RCE-equivalent».

`docs/informes/evidencia/mcp-sandbox.md`: la regla del sandbox se cumple en los dos servidores,
como root y como usuario sin privilegios. La primera versión del lanzador solo se lo indicaba a
`chrome-devtools`; `@playwright/mcp`, por su cuenta, abre su Chromium sin sandbox en cualquier
Linux. Se corrigió pasándole `--sandbox` o `--no-sandbox` de forma explícita.

## Cuándo revisarla
Al añadir un servidor nuevo (criterios en `docs/mcp.md`) o si un servidor cambia su modelo de
permisos.
