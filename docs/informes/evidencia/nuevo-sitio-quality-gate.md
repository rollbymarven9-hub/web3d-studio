# Puerta de calidad

- Proyecto: sitio de prueba «prueba-scaffold», creado con `npm run new:site -- prueba-scaffold`,
  instalado con `npm ci` y comprobado desde su carpeta con `bash ../../scripts/quality-gate.sh .`.
  Se borró tras la prueba.
- Fecha: 2026-12-16 12:20 UTC
- Node v22.23.5, npm 10.9.9

| Paso | Resultado | Duración | Última línea |
|---|---|---|---|
| Tipos (tsc) | ✅ pasa | 4 s | `✓ Types generated successfully` |
| Lint (eslint) | ✅ pasa | 4 s | `` |
| Pruebas unitarias | ✅ pasa | 1 s | `` |
| Compilación de producción | ✅ pasa | 9 s | `Wrote out/_headers (CSP allows 22 inline script hashes, no 'unsafe-inline' for scripts)` |
| Pruebas de navegador | ✅ pasa | 232 s | `  76 passed (3.8m)` |
| Dependencias (npm audit) | ✅ pasa | 0 s | `found 0 vulnerabilities` |
| Auditoría de lanzamiento | ✅ pasa | 0 s | `PASS` |

**Resultado: todos los pasos pasan.**
