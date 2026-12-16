# ADR-0011 — Guardián de arranque: el héroe solo es un escenario si la aplicación llega

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
El héroe con scroll apila sus capítulos y deja uno a la vista; a los demás los trae JavaScript.
Ese CSS se aplicaba siempre que el navegador tuviera scripts activados: `@media (scripting: none)`
solo cubría el caso de JavaScript desactivado. Si un script propio no cargaba, o cargaba y no
llegaba a ejecutarse, tres de los cuatro capítulos quedaban ocultos sin remedio. Medido: con los
chunks sustituidos por archivos vacíos, el capítulo «eje» seguía con opacidad 0.

## Decisión
- Un script en línea en el `<head>` del layout (`src/lib/boot.ts`; ES5, 414 bytes) pone
  `<html data-js="loading">` antes del primer pintado y define `window.__appStarted()`.
- La variante `still` de `src/app/theme.css` se aplica cuando `<html>` no lleva `data-js`: el CSS
  del escenario solo rige mientras la marca existe.
- El guardián retira la marca en el primero de estos casos: un script de `/_next/` no carga;
  pasan 3 s desde `load` sin que la aplicación arranque; pasan 10 s desde que empezó.
- `BootMark`, un componente cliente del layout, reclama la página para la aplicación y deja
  `data-js="ready"`.
- Rendirse es definitivo. Si la aplicación llega después, `canRender3D()` devuelve falso y la
  página se queda en modo estático: no cambia de forma bajo quien ya la está leyendo.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Solo `@media (scripting: none)` | No cubre el script que falla ni la aplicación que no arranca |
| HTML del servidor en modo estático y paso a escenario al hidratar | La página cambiaría de forma en todas las cargas buenas |
| Ocultar los capítulos desde JavaScript | Se verían los cuatro hasta la hidratación, y luego saltarían |
| Estilos dentro de `<noscript>` | Igual que `scripting: none`: solo cubre JavaScript desactivado |

## Consecuencias
- Hay un script en línea propio. Su hash entra en la CSP como los de Next.js (ADR-0004).
- `<html>` lleva `suppressHydrationWarning`, como pide la guía de Next.js para este patrón.
- React escribe ese script detrás de la hoja de estilos y de los scripts asíncronos del
  `<head>`, así que puede no ver el fallo de un script que falle muy pronto. Para eso están los
  dos plazos.
- Con una conexión tan lenta que la aplicación tarde más de 10 s, el visitante ve la versión
  estática aunque su equipo pudiera con la escena. Es el lado seguro.
- Los plazos (3 s y 10 s) son una elección razonada. No se han contrastado con visitas reales.
- Solo vigila scripts de `/_next/`: un script de terceros bloqueado no deja la página sin 3D.

## Evidencia
`tests/e2e/fallbacks.spec.ts`, grupo «la aplicación no arranca»: script abortado; scripts vacíos
(reloj simulado, 3 s); scripts retenidos (10 s, y sigue en estático cuando llegan). La primera
prueba de `story.spec.ts` afirma `data-js="ready"` en la carga normal. El patrón del script en
línea se leyó en
`apps/demo/node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`.

## Cuándo revisarla
Si el héroe deja de ocultar contenido por CSS, o si medidas de campo muestran arranques
legítimos de más de 10 s.
