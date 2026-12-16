# Agentes

Diez subagentes reales de Claude Code, definidos en `.claude/agents/`. Cada uno arranca con un
contexto propio y vacío, lee su manual (el cuerpo del archivo) y recibe precargada la skill de su
área. Por qué se organizó así: `docs/decisiones/0010-agentes-y-orquestacion.md`.

## Quién es quién

| N.º | Agente | Skill precargada | Herramientas | Entrega |
|---|---|---|---|---|
| 01 | `arquitecto-principal` | `protocolo-proyecto`, `arquitectura-web3d` | Archivo, terminal, web, skills y delegación en los otros nueve | Plan por fases, estructura, ADR, riesgos |
| 02 | `director-creativo` | `direccion-visual` | Todas menos delegar | Concepto, tokens, guion del scroll, crítica visual |
| 03 | `ingeniero-3d` | `escena-3d` | Todas menos delegar | Escena, con draw calls, triángulos y peso medidos |
| 04 | `especialista-animacion` | `animacion-scroll` | Todas menos delegar | Patrón de movimiento probado en tres modos |
| 05 | `ingeniero-frontend` | `frontend-next` | Todas menos delegar | Páginas y componentes con tipos, lint y pruebas |
| 06 | `ingeniero-backend` | `integracion-apis` | Todas menos delegar | Endpoints con pruebas y documentación |
| 07 | `especialista-ciberseguridad` | `seguridad-web` | Lectura, edición, terminal, web y skills; sin navegador MCP ni delegación | Informe de hallazgos y correcciones de configuración |
| 08 | `ingeniero-rendimiento` | `rendimiento-web` | Todas menos delegar | Tabla antes/después con método y entorno |
| 09 | `ingeniero-qa` | `control-calidad`, `pruebas-web` | Todas menos delegar | Tabla del control de calidad y pendientes |
| 10 | `ingeniero-devops` | `git-github` | Todas menos delegar | Procedimiento ejecutado y plan de vuelta atrás |

«Todas menos delegar» significa que el agente hereda las herramientas de la sesión (incluidos los
servidores MCP) salvo la de lanzar otros agentes. Los permisos de `.claude/settings.json` se
aplican igual a todos.

## Cómo se usan

**La sesión principal orquesta.** Es la forma por defecto: tú hablas con Claude Code, que decide
si el trabajo merece un especialista, redacta el encargo y comprueba lo que vuelve.

```text
Usa el agente ingeniero-qa para pasar el control de calidad de apps/demo y dame la tabla.
```

**El arquitecto como hilo principal** (opcional). Su manual sustituye al prompt por defecto y
puede delegar en los otros nueve:

```bash
claude --agent arquitecto-principal
```

**Varios a la vez.** Solo cuando los encargos son independientes (por ejemplo, revisión de
seguridad y medición de rendimiento sobre el mismo build). Cada agente consume por separado.

## El encargo

Un agente no ve la conversación. El encargo lleva siempre (skill `prompts-y-briefs`):

1. Objetivo y para qué sirve.
2. Contexto: qué existe, qué se decidió, qué se descartó.
3. Archivos donde mirar y donde escribir.
4. Restricciones: qué no tocar, qué reglas aplican.
5. Criterio de «hecho»: la comprobación que debe pasar.
6. Formato de respuesta: qué cifras, qué salida de comandos, qué queda sin verificar.

## Reparto habitual por fase

| Fase | Dirige | Colaboran |
|---|---|---|
| A. Análisis | `arquitecto-principal` | `director-creativo` |
| B. Investigación | `arquitecto-principal` | El especialista del área; `especialista-ciberseguridad` si hay herramienta nueva |
| C. Arquitectura | `arquitecto-principal` | `ingeniero-3d`, `ingeniero-backend` |
| D. Diseño | `director-creativo` | `especialista-animacion`, `ingeniero-3d` |
| E. Implementación | `ingeniero-frontend` | `ingeniero-3d`, `especialista-animacion`, `ingeniero-backend` |
| F. Pruebas | `ingeniero-qa` | `especialista-ciberseguridad` |
| G. Optimización | `ingeniero-rendimiento` | `ingeniero-3d`, `ingeniero-frontend` |
| H. Entrega | `ingeniero-qa` (informe) | `ingeniero-devops` (solo con autorización para publicar) |

## Reglas de coordinación

- Lo que devuelve un agente es un resumen: se comprueba antes de darlo por bueno (se ejecuta la
  prueba, se abre el archivo, se mira la captura).
- No se delega lo pequeño ni la comprensión del problema.
- Dos agentes no editan el mismo archivo a la vez.
- Ningún agente hace commit, push ni despliegue por iniciativa propia.
- Un agente que encuentra un problema fuera de su área lo describe para el responsable; no lo
  arregla por su cuenta.

## Límites de cada agente, en una línea

| Agente | No hace |
|---|---|
| `arquitecto-principal` | Implementar funcionalidades grandes |
| `director-creativo` | Programar la escena o la lógica de animación |
| `ingeniero-3d` | Escribir en el almacén de scroll ni cambiar la dirección visual |
| `especialista-animacion` | Tocar cámara u objetos de la escena |
| `ingeniero-frontend` | Lógica de servidor |
| `ingeniero-backend` | Dar por probado un procedimiento que aquí no se ha ejercitado |
| `especialista-ciberseguridad` | Relajar una protección para que pase una prueba; probar sistemas ajenos |
| `ingeniero-rendimiento` | Escribir cifras que no haya medido |
| `ingeniero-qa` | Declarar superado lo que no ejecutó |
| `ingeniero-devops` | Publicar sin un sí explícito para esa publicación |

## Mantenimiento

- Cambiar un agente es editar su archivo. `npm run env:check` valida el frontmatter, que las
  skills precargadas existan y que los agentes citados en `Agent(...)` existan.
- `claude plugin validate .claude --strict` es el validador oficial; comprueba menos que
  `env:check`.
- Carga verificada en Claude Code 2.1.348: los diez agentes aparecen en el evento inicial de una
  sesión abierta en la raíz (`docs/informes/evidencia/claude-code-carga.json`). Que cada agente
  haga bien su trabajo en un encargo real **no se ha probado**: solo que se registra.
