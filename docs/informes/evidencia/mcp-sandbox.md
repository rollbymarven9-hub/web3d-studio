# Sandbox de Chromium en los servidores MCP

- Fecha: 2026-12-16
- Dónde: contenedor de la nube (Linux, sin GPU), que trabaja como `root`
- Versiones: `@playwright/mcp` 0.0.87 (con `playwright-core` 1.66.0-alpha-2026-12-10),
  `chrome-devtools-mcp` 1.16.0, Chromium de Playwright (revisión 1243) y `playwright-core` 1.63.0
  en la app

## Qué se quería saber

La regla del proyecto (ADR-0006) es que el navegador de los servidores MCP solo va sin sandbox
cuando el proceso es `root` en Linux. Una revisión encontró que `scripts/mcp/launch.mjs` solo se
lo indicaba a `chrome-devtools`. Había que comprobar qué hace `@playwright/mcp` por su cuenta y
si el sandbox funciona de verdad con un usuario normal.

## Qué hace Playwright por defecto

Leído en `node_modules/playwright-core/lib/coreBundle.js` de la raíz, que es la copia que usa
`@playwright/mcp` (`validateBrowserConfig`): en Linux, con el Chromium que instala Playwright,
`chromiumSandbox` queda en `false`; en los demás sistemas, en `true`. Y `--no-sandbox` se añade
siempre que `chromiumSandbox` no es `true`.

Ejecutado con `playwright-core` como biblioteca y el usuario `nobody` (uid 65534, mediante
`setpriv --reuid=65534 --regid=65534 --clear-groups`):

| Usuario | Opción | Resultado |
|---|---|---|
| `nobody` | Por defecto | Arranca. El proceso principal y los zygotes llevan `--no-sandbox` |
| `nobody` | `chromiumSandbox: true` | Arranca y carga una página. Ningún proceso lleva `--no-sandbox` |
| `root` | `chromiumSandbox: true` | No arranca: `Chromium sandboxing failed!` |

## El arreglo

`scripts/mcp/launch.mjs` pasa ahora a `@playwright/mcp` `--sandbox` si el usuario no es `root` y
`--no-sandbox` si lo es. `chrome-devtools-mcp` ya recibía `--chromeArg=--no-sandbox` solo como
`root`.

```
$ node scripts/mcp/launch.mjs playwright --print        # como root
… cli.js --headless --isolated --output-dir … --browser chromium --executable-path … --no-sandbox
$ node scripts/mcp/launch.mjs playwright --print        # como nobody
… cli.js --headless --isolated --output-dir … --browser chromium --executable-path … --sandbox
```

## Prueba con los servidores reales

`node scripts/mcp/smoke-test.mjs --deep` (protocolo MCP real: cada navegador carga la demo
compilada y lee los contadores de la escena), con `SOFTWARE_GL=1`. Mientras corría, se anotó
cada 0,25 s la línea de órdenes de todos los procesos de Chromium del usuario.

| Usuario | Servidor | Resultado | Líneas con `--no-sandbox` |
|---|---|---|---|
| `nobody` | `chrome-devtools` | Pasa: 30 fotogramas, 17 llamadas de dibujo, 18 274 triángulos | 0 de 571 |
| `nobody` | `playwright` | Pasa: 35 fotogramas, 17 llamadas de dibujo, 18 274 triángulos | 0 de 483 |
| `root` | Los tres | 3 de 3 (`mcp-smoke-test.json`, en esta carpeta) | No se anotó |

Las 571 líneas son de la primera pasada, con los dos servidores a la vez. En ella `playwright`
abrió su navegador con sandbox pero falló al escribir en `.playwright-mcp/`, que pertenece a
`root`: un límite del montaje de la prueba, no del sandbox. Se repitió con esa carpeta cedida a
`nobody` durante la prueba (segunda fila) y se devolvió después a `root`.

## Lo que no se ha comprobado

- macOS y Windows: el sandbox queda activo según el código leído; no se ha ejecutado.
- Distribuciones de Linux que restringen los espacios de nombres de usuario sin privilegios
  (este contenedor los permite). Ahí el navegador con sandbox puede no arrancar; el error lo
  dice, y el lanzador no lo desactiva por su cuenta.
- Las pruebas y los scripts de la app (`test:e2e`, `capture`, `make-og`) usan Playwright como
  biblioteca y abren Chromium sin sandbox, que es su valor por defecto. Solo cargan el sitio
  local.
