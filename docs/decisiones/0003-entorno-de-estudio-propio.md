# ADR-0003 — Iluminación por entorno generado en código, sin HDRI

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
El metal pulido solo muestra reflejos: necesita un mapa de entorno. Lo habitual es `<Environment>`
de Drei con un archivo HDR, que por defecto se descarga de un CDN. La CSP del sitio no permite
otros orígenes (`connect-src 'self'`) y el chunk 3D tiene presupuesto de peso.

## Decisión
`StudioEnvironment.tsx` dibuja una vez cinco paneles emisivos y una cúpula en un cube map de
256 px en media precisión (`HalfFloatType`), y three.js lo prefiltra para los reflejos rugosos.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| `<Environment preset>` de Drei | Descarga el HDR de otro origen: lo bloquea la CSP y añade una petición |
| HDR autoalojado con `<Environment files>` | Cientos de KB de textura más el cargador en el bundle |
| Solo luces directas | El metal queda negro donde no hay reflejo |

## Consecuencias
Ninguna petición de red ni decodificación de textura; seis renders pequeños al montar. El aspecto
se ajusta editando la lista `LIGHTS` en código, no cambiando un archivo. No sirve para escenas que
necesiten un entorno fotográfico reconocible.

## Evidencia
Medido en el build de la demo: el chunk 3D bajó 70 KB de JavaScript (25 KB con gzip) al sustituir
`<Environment>`. La escena pasa el e2e sin peticiones a otros orígenes.

## Cuándo revisarla
Si un proyecto necesita reflejos de un lugar real: entonces HDR autoalojado y comprimido, con su
peso contado en el presupuesto.
