# ADR-0005 — Material de terceros como referencias fijadas por commit y hash

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Existen colecciones públicas de skills de buena calidad (three.js, GSAP, calidad web, diseño de
interfaces). Instalarlas tal cual como skills del proyecto tenía cuatro problemas: decenas de
descripciones en inglés compitiendo por activarse, solapamiento entre ellas, contenido que puede
cambiar sin aviso y texto de terceros cargado con autoridad de instrucción.

## Decisión
El material se guarda **sin modificar** en `.claude/references/<fuente>/`, fuera de
`.claude/skills/`, fijado por repositorio, commit y SHA-256 de cada archivo en `skills.lock.json`.
Veinte skills propias en español actúan de índice: recogen lo comprobado en este proyecto y remiten
al archivo concreto de la referencia cuando hace falta detalle.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Instalar cada colección como plugin o skill | Listado de skills saturado, activaciones cruzadas, actualización no controlada |
| Reescribirlo todo en skills propias | Duplicar miles de líneas que ya mantiene su autor |
| Enlazar a GitHub sin copia | No funciona sin red y el contenido puede cambiar o desaparecer |

## Consecuencias
- Solo se incluyen fuentes con licencia MIT o Apache-2.0 y archivo de licencia, que se conserva.
- `npm run skills:verify` detecta cualquier archivo cambiado o ausente.
- Actualizar es explícito: `npm run skills:sync -- --update` y revisar lo que cambió.
- Las referencias son consulta, no norma: ante conflicto mandan las skills y reglas del proyecto.
- Algunos enlaces internos de las referencias apuntan a archivos que no se incluyeron.

## Evidencia
`node scripts/vendor-skills.mjs verify` → «41 files from 5 sources match the lock». Prueba
negativa: al añadir texto a un archivo, `verify` termina con código 1 y `sync` lo restaura.

## Cuándo revisarla
Si una fuente deja de mantenerse o cambia de licencia, o si Claude Code documenta un mecanismo
propio para fijar skills de terceros por commit.
