# ADR-0002 — Sitios como export estático de Next.js

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Los sitios del estudio son, de partida, páginas de presentación sin cuentas ni datos por usuario.
Deben poder alojarse en cualquier parte, incluido un VPS con nginx, y abrir rápido.

## Decisión
`next.config.ts` usa `output: 'export'`, `trailingSlash: true` e `images: { unoptimized: true }`.
`npm run build` deja el sitio completo en `out/`.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Servidor Node de Next.js | Coste, mantenimiento y superficie de ataque sin necesidad funcional |
| Vite + React sin framework | Se pierde el HTML generado en build, metadatos, rutas y `next/font` |
| Astro | Válido; se eligió Next.js por ser el stack pedido y por el ecosistema de R3F |

## Consecuencias
- Cualquier servidor de archivos sirve el sitio; no hay proceso que vigilar.
- Sin servidor no hay nonces por petición: la CSP usa hashes (ADR-0004).
- No hay optimización de imágenes en tiempo de petición: se entregan ya optimizadas.
- Cache Components y Partial Prefetching no son compatibles con el export y quedan apagados.
- Formularios, cuentas o datos requieren una función aparte o quitar el export, con un ADR nuevo.

## Evidencia
`npm run build` genera `out/` y el e2e (76 ejecuciones en dos perfiles) corre contra ese directorio,
servido por `scripts/serve-out.mjs`. Limitaciones leídas en
`node_modules/next/dist/docs/app/guides/static-exports.md` de la versión instalada.

## Cuándo revisarla
Cuando un proyecto necesite lógica de servidor que no resuelva una función aislada.
