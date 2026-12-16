@AGENTS.md

# App de referencia

Sitio de una sola página con una escena 3D dirigida por el scroll. Es una marca ficticia creada
para la demostración. Las reglas generales están en el `CLAUDE.md` de la raíz del repositorio.

- Comandos: `npm run dev`, `build`, `preview`, `typecheck`, `lint`, `test:unit`, `test:e2e`,
  `capture`, `legibility`, `lighthouse`.
- Después de tocar el encuadre, el velo, los colores o el texto del héroe: `npm run build &&
  npm run legibility` (contraste del texto sobre la escena; no forma parte del control de calidad).
- Las pruebas de navegador corren contra `out/`: ejecutar `npm run build` antes.
- `three` está fijado en una versión exacta. No subirla sin un ADR.
- Cada origen externo nuevo exige ampliar la CSP en `scripts/security-headers.mjs`.
- Si esta carpeta es una copia creada con `new:site`, empezar por `docs/brief.md` y la skill
  `nuevo-sitio-3d`.
