# ADR-0001 — `three` fijado en 0.182.0

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
La demo exige consola limpia: cualquier aviso hace fallar las pruebas de navegador. Desde la
revisión r183, three.js marca `THREE.Clock` como obsoleto y escribe un aviso en consola al usarlo.
React Three Fiber 9.8.2, la última versión publicada, sigue usando `Clock` internamente.

## Decisión
`three` y `@types/three` se instalan en la versión exacta `0.182.0`, sin rango.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Usar la última (`0.187.0`) y filtrar el aviso en las pruebas | Ampliar el filtro de consola tapa avisos reales; la regla es consola limpia |
| Parchear React Three Fiber | Un parche local se pierde en cada instalación y hay que mantenerlo |
| Sustituir R3F por three.js imperativo | Reescritura completa de la escena por un aviso |

## Consecuencias
Se renuncia a lo que añadan las versiones 0.183–0.187. Los ejemplos y la documentación de three
más recientes pueden usar APIs que aquí no existen: consultar siempre el código de
`node_modules/three/` de la versión instalada.

## Evidencia
Con `three@0.187.0` las pruebas e2e fallaban por el aviso de `THREE.Clock`; con `0.182.0` pasan
(76 de 76 ejecuciones). `npm view three version` devuelve `0.187.0` y `npm view @react-three/fiber version`
devuelve `9.8.2` a 2026-12-16.

## Cuándo revisarla
Cuando React Three Fiber publique una versión que no use `THREE.Clock`. Subir entonces `three` y
`@types/three` a la vez y repetir el control de calidad completo.
