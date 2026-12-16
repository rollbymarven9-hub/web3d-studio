# ADR-0004 — Política de contenido por hashes calculados tras el build

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Next.js escribe datos en `<script>` en línea dentro del HTML. Una CSP estricta los bloquearía, y un
export estático no puede emitir un nonce distinto por petición.

## Decisión
`scripts/security-headers.mjs` se ejecuta al final de `npm run build`: lee el HTML de `out/`,
calcula el SHA-256 de cada script en línea y escribe las cabeceras con esos hashes en `out/_headers`
(o en formato nginx o JSON). No hay `'unsafe-inline'` ni `'unsafe-eval'` para scripts.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| `script-src 'unsafe-inline'` | Anula la protección contra XSS, que es para lo que sirve la CSP |
| Nonces | Requieren un servidor que genere uno por respuesta |
| Sin CSP | Un script inyectado tendría vía libre |

## Consecuencias
- Los hashes cambian con el contenido: las cabeceras se regeneran en cada build y deben
  desplegarse junto con el HTML del mismo build.
- `style-src-attr 'unsafe-inline'` se mantiene porque el HTML del servidor, GSAP y R3F escriben
  atributos `style`. No hay `<style>` en línea.
- Cada origen externo nuevo exige editar la directiva concreta y justificarlo.

## Evidencia
El build informa «CSP allows 22 inline script hashes»: los de Next.js y el del guardián de
arranque (ADR-0011), el único script en línea propio. `tests/e2e/page.spec.ts` comprueba las
cabeceras servidas y toda violación de CSP rompe el e2e como error de consola.

## Cuándo revisarla
Si el proyecto pasa a tener servidor (entonces nonces) o si Next.js deja de emitir scripts en línea.
