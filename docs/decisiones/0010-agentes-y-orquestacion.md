# ADR-0010 — Diez subagentes reales; la sesión principal orquesta

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
Se pidieron diez agentes especializados, sin simular independencia si el entorno no la ofrece.
Claude Code admite subagentes reales definidos en `.claude/agents/*.md`, con contexto propio,
herramientas restringibles y skills precargadas.

## Decisión
- Diez archivos en `.claude/agents/`, uno por especialidad, con `model: inherit`.
- La sesión principal reparte los encargos y comprueba los resultados. De forma opcional,
  `claude --agent arquitecto-principal` pone al arquitecto como hilo principal y le permite
  delegar en los otros nueve.
- Los especialistas no delegan (`disallowedTools: Agent`). El de ciberseguridad tiene una lista
  cerrada de herramientas, sin navegador MCP.
- El conocimiento vive en las skills; el agente precarga solo la de su área y consulta el resto.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Un solo agente con diez «roles» en el prompt | Simula independencia que no existe; un solo contexto |
| Agentes que se llaman entre sí libremente | Cadenas difíciles de seguir y consumo sin control |
| Un modelo distinto por agente | El usuario no lo pidió; `inherit` respeta el modelo de su sesión |

## Consecuencias
Un agente empieza sin el contexto de la conversación: el encargo debe ser autosuficiente (skill
`prompts-y-briefs`). Lo que devuelve es un resumen que hay que verificar. Usar varios a la vez
multiplica el consumo; no se delega lo pequeño.

## Evidencia
Validación de carga y prueba real: `docs/informes/informe-final.md`, sección de agentes.

## Cuándo revisarla
Si la práctica muestra que un agente no se usa o que dos se solapan.
