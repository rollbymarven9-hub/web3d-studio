---
paths:
  - "apps/*/tests/**"
  - "apps/*/playwright.config.ts"
  - "apps/*/vitest.config.mts"
---

# Al tocar pruebas

Procedimiento completo: skills `pruebas-web` y `control-calidad`. Lo que no se rompe:

- Las pruebas de navegador corren contra el export de producción (`npm run build` antes).
- Para saber que algo ha ocurrido se espera a su estado, no a un tiempo. `waitForTimeout` solo
  para una ventana de medida, para demostrar que algo no ocurre o para dejar asentarse una
  transición antes de pasar axe.
- Comprobar el estado de la escena (draw calls, triángulos, progreso), no sus píxeles. La única
  herramienta que lee píxeles es `npm run legibility` (contraste del texto sobre la escena) y por
  eso queda fuera del control de calidad.
- Una prueba de tamaño de pantalla fija su tamaño y vive en `tests/e2e/viewports.spec.ts`, que
  solo corre en el perfil `desktop`.
- Toda prueba exige consola limpia: `test` y `expect` se importan de `tests/e2e/fixtures.ts`,
  nunca de `@playwright/test`. El único mensaje ignorado es el del driver por software («GPU
  stall due to ReadPixels»); ese filtro no se amplía. Lo que una prueba provoca a propósito se
  afirma con `problemsOf(page)` y se retira.
- No se desactiva una prueba ni se sube un umbral para que pase. Si la prueba era incorrecta,
  se corrige explicando por qué.
- `@playwright/test` y `playwright-core` van en la misma versión exacta.
- Después del último cambio: `npm run gate` desde la raíz.
