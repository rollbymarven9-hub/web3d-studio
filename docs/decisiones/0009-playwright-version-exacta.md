# ADR-0009 — Playwright en versión exacta

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Cada versión de Playwright espera una revisión concreta de Chromium. El contenedor de la nube trae
Chromium ya instalado para Playwright 1.63.0 y no permite descargar otro. Además, con
`@playwright/test` y `playwright-core` en versiones distintas aparecieron errores de tipos.

## Decisión
`@playwright/test` y `playwright-core` se instalan en `1.63.0` exacto.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Rango `^1.x` | Una instalación nueva pediría otro Chromium y las pruebas no arrancarían |
| Apuntar a un Chrome del sistema | No existe en el contenedor; resultados distintos por máquina |

## Consecuencias
En otra máquina hay que instalar el navegador de esa versión (`npx playwright install chromium`).
Solo se prueba Chromium: Firefox y WebKit no están instalados en el contenedor.

## Evidencia
`npm run test:e2e` → 76 de 76 ejecuciones superadas con Chromium en
`/opt/pw-browsers/chromium-1243`.

## Cuándo revisarla
Cuando cambie el navegador preinstalado del entorno, o al añadir WebKit y Firefox en una máquina
propia o en CI.
