# ADR-0007 — Context7 fuera de la configuración por defecto

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Context7 es un servidor MCP remoto de documentación de bibliotecas. Se probó para cubrir la
consulta de documentación técnica actualizada.

## Decisión
No se incluye en `.mcp.json`. La documentación se consulta en `node_modules/` de la versión
instalada (Next.js incluye la suya en `node_modules/next/dist/docs/`), en el servidor `pmndrs-docs`
y en `.claude/references/`.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Incluirlo sin clave | Responde al saludo pero las llamadas fallan: «Monthly quota exceeded» |
| Incluirlo con una clave en el repositorio | Un secreto no se versiona |

## Consecuencias
Sin búsqueda unificada de documentación de terceros. A cambio, lo que se lee corresponde
exactamente a la versión instalada. Quien quiera Context7 puede añadirlo con su propia clave
gratuita; los pasos están en `docs/mcp.md`.

## Evidencia
`docs/informes/evidencia/mcp-smoke-test-context7-sin-clave.json`: `initialize` y `tools/list`
correctos (2 herramientas); `resolve-library-id` devuelve el error de cuota.

## Cuándo revisarla
Si el usuario crea una clave y decide usarlo, o si el servicio cambia su cuota sin clave.
