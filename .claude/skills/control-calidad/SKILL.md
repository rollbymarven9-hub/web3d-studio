---
name: control-calidad
description: Control de calidad obligatorio antes de dar por terminado cualquier proyecto o entrega - los doce pasos (build, tipos, lint, pruebas, navegación, responsive, accesibilidad, seguridad, rendimiento, consola, escena 3D, pendientes) y la puerta de calidad automatizada. Usar antes de entregar, al cerrar una fase o cuando se pida verificar el estado de un sitio.
argument-hint: "[carpeta de la app, por defecto apps/demo]"
---

# Control de calidad

Un proyecto no está terminado hasta que estos doce pasos tienen evidencia. La mayoría los
ejecuta un solo comando.

## Puerta automatizada

Desde la raíz del repositorio:

```bash
bash scripts/quality-gate.sh                 # apps/demo
bash scripts/quality-gate.sh apps/<sitio>    # otra app
LIGHTHOUSE=1 bash scripts/quality-gate.sh    # añade Lighthouse (lento)
SOFTWARE_GL=1 LIGHTHOUSE=1 bash scripts/quality-gate.sh   # máquinas sin GPU
```

Ejecuta todos los pasos aunque alguno falle, para ver de una vez todo lo que está mal. Termina
con código 0 solo si todos pasan y escribe el resumen en `<app>/test-results/quality-gate.md`
y un registro por paso en `<app>/test-results/gate-*.log`.

## Los doce pasos

| # | Paso | Cómo | Evidencia |
|---|---|---|---|
| 1 | Build de producción | puerta: `npm run build` | `gate-compilación-de-producción.log` |
| 2 | TypeScript | puerta: `npm run typecheck` | registro del paso |
| 3 | Lint | puerta: `npm run lint` | registro del paso |
| 4 | Pruebas automatizadas | puerta: `test:unit` y `test:e2e` | recuento de pruebas superadas |
| 5 | Enlaces y navegación | e2e (`page.spec.ts`) y auditoría de lanzamiento (`audit_site.py`) | registro de ambos |
| 6 | Vistas responsive | e2e en perfiles `desktop` y `mobile` y en los tamaños de `viewports.spec.ts` (tableta, ventana casi cuadrada, móvil bajo y tumbado); `npm run capture` y **mirar** las capturas | registro de e2e; capturas en `test-results/shots/` |
| 7 | Accesibilidad | e2e (`a11y.spec.ts`, axe), recorrido con teclado y, si cambió el héroe, `npm run legibility` | registro, nota del recorrido y `test-results/legibility/report.json` |
| 8 | Dependencias y seguridad | puerta: `npm audit --omit=dev`; cabeceras comprobadas en e2e | registro del paso |
| 9 | Rendimiento | `LIGHTHOUSE=1`; `vitals.spec.ts` | `test-results/lighthouse/summary.json` |
| 10 | Errores de consola | e2e: toda prueba falla ante cualquier error o aviso | registro de e2e |
| 11 | Escenas 3D | e2e (`story.spec.ts`): la escena dibuja, responde al scroll y cambia de acabado; `npm run mcp:test -- --deep` | draw calls y triángulos reales |
| 12 | Problemas pendientes | A mano, en el informe de entrega | sección «Problemas pendientes» y «No verificado» |

Los pasos 6 (mirar las capturas), 7 (teclado) y 12 no los hace la máquina. La medida de
contraste del paso 7 tampoco va dentro de la puerta: tarda unos minutos con WebGL por software y
solo hace falta cuando cambian el texto, el velo, la cámara o los colores del héroe.

## Reglas

- **No declarar superado lo que no se ejecutó.** Si un paso no pudo correr, se escribe «no
  ejecutado» y el motivo.
- **Pegar la salida real**: la tabla de `test-results/quality-gate.md` y las cifras de Lighthouse tal como
  salieron, también cuando son malas.
- **Un fallo se corrige o se documenta**, nunca se tapa: no se desactiva una prueba, no se
  amplía un filtro de consola ni se sube un umbral para que pase.
- **Una ejecución parcial no vale**: Lighthouse reintenta una vez y, si alguna de sus tres
  pasadas no termina, el paso falla.
- Las cifras de rendimiento obtenidas sin GPU se presentan con esa advertencia.
- Repetir la puerta completa después del último cambio, no antes.

## Informe

Usar la plantilla `.claude/skills/protocolo-proyecto/templates/informe-entrega.md`. Mínimo:

1. Tabla de la puerta de calidad.
2. Rendimiento medido, con método y desviaciones respecto a los objetivos.
3. Qué se comprobó a mano.
4. Qué **no** se verificó y por qué.
5. Problemas pendientes y próximos pasos.

## Si la puerta falla

1. Leer el registro del paso (`test-results/gate-<paso>.log`), no solo la última línea.
2. Reproducir el paso suelto (`npm run test:e2e -- -g "nombre"`).
3. Arreglar la causa (skill `depuracion-web3d`) y añadir el caso a `docs/errores-conocidos.md`
   si puede repetirse.
4. Ejecutar la puerta completa otra vez.
