# Informe de entrega — <nombre del sitio>

Fecha: <aaaa-mm-dd> · Versión: <commit o etiqueta>

## Qué se entrega
Qué hace el sitio y qué incluye esta entrega.

## Cómo ejecutarlo
```bash
npm ci
npm run dev        # desarrollo
npm run build      # producción (export estático en out/)
npm run preview    # servir out/ con las cabeceras de producción
```

## Resultados de la puerta de calidad
Pegar la tabla de `test-results/quality-gate.md` tal cual salió.

## Rendimiento medido
| Métrica | Objetivo | Móvil | Escritorio | Cómo se midió |
|---|---|---|---|---|
| LCP | ≤ 2,5 s | | | |
| CLS | ≤ 0,1 | | | |
| INP | ≤ 200 ms | | | |
| FPS | 60 | | | |

Desviaciones respecto al objetivo y su causa.

## Accesibilidad
Qué se comprobó de forma automática y qué a mano. Qué no se comprobó.

## Seguridad
Cabeceras, dependencias, secretos. Resultado de `npm audit`.

## No verificado
Lo que no se pudo comprobar y por qué (por ejemplo: sin GPU real, sin Safari).

## Problemas pendientes
| Problema | Impacto | Propuesta |
|---|---|---|

## Próximos pasos
- 
