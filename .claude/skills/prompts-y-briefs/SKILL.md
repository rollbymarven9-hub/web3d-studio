---
name: prompts-y-briefs
description: Ingeniería de prompts para el estudio - encargos claros a los agentes especializados, prompts para generar imágenes, vídeo o modelos 3D de un hero, y redacción y mejora de skills y agentes de Claude Code. Usar al delegar trabajo en un subagente, al preparar recursos generados con IA o al crear o ajustar una skill o un agente.
---

# Prompts y encargos

## 1. Encargos a agentes

Un agente empieza sin nada de lo que se ha hablado: solo sabe lo que diga el encargo. Un buen
encargo ocupa unas líneas y contiene:

```
Objetivo      Qué debe existir o saberse al terminar, y para qué se va a usar.
Contexto      Lo que ya se sabe y el agente no: decisiones tomadas, lo ya descartado y por qué.
Archivos      Rutas concretas que debe leer o tocar. Lo que no debe tocar.
Restricciones Versiones fijadas, reglas de seguridad, presupuesto de rendimiento, estilo.
Hecho         Cómo se comprueba: comando que debe pasar, cifra a alcanzar.
Respuesta     Formato del informe: qué cambió, qué ejecutó con su salida real, qué no pudo verificar.
```

- Pedir la **salida real** de los comandos, no un resumen de que «todo pasa».
- Dar el problema, no la conclusión: un agente al que se le entrega una hipótesis tiende a confirmarla.
- Un encargo por agente. Si no se puede escribir claro, es que la tarea no está entendida.
- Lo que devuelve es un informe: comprobar lo importante antes de darlo por bueno.
- En paralelo solo lo que no toca los mismos archivos.

Ejemplo:

```
Objetivo: los chunks 3D de apps/demo deben bajar de 240 kB gzip sin cambiar el aspecto.
Contexto: three está fijado en 0.182.0 (ADR-0001) y no se sube. El entorno ya es propio
(StudioEnvironment.tsx). Sospecho de los imports de drei en Orrery.tsx, sin confirmar.
Archivos: apps/demo/src/components/story/*. No tocar src/lib/story.ts ni los tests.
Restricciones: sin dependencias nuevas; consola limpia.
Hecho: npm run build && npm run test:e2e en verde; tamaño nuevo del chunk medido con gzip.
Respuesta: qué cambiaste, tamaño antes y después con el comando usado, y qué no pudiste verificar.
```

## 2. Recursos generados con IA

Generar cuesta créditos del usuario: **decir cuántas imágenes y vídeos se van a generar y
esperar un sí**. Ningún servicio de generación está configurado en el proyecto.

Estructura de un prompt de imagen o vídeo para un hero:

1. **Sujeto** con precisión: material, color, detalles que lo identifican.
2. **Encuadre y lente**: centrado, tres cuartos, 85 mm, con aire alrededor (va a girar o abrirse).
3. **Luz**: principal, contraluz en el color de acento, sombra de contacto.
4. **Fondo**: el color exacto de la página, por nombre y hexadecimal, sin horizonte ni textura.
5. **Movimiento** (vídeo): un solo plano continuo, velocidad constante, 5–8 s, sin cortes.
6. **Exclusiones**: sin texto, logotipos, marcas de agua, personas ni objetos que aparezcan.

Fórmulas completas (fotograma inicial, final de despiece, órbita, acercamiento, ensamblaje):
`hermes/web-studio/skills/cinematic-scroll-hero/references/prompts.md`.

Reglas: revisar cada imagen antes de usarla como base de un vídeo; no pedir marcas, personas
reales ni estilos de artistas concretos; anotar herramienta, fecha y prompt junto al recurso.

## 3. Skills y agentes de Claude Code

**Skill** (`.claude/skills/<nombre>/SKILL.md`):

- La `description` es lo único que se ve antes de cargarla: dice qué hace **y cuándo usarla**,
  con las palabras que usaría quien pide la tarea. Menos de 1 536 caracteres; mejor 200–350.
- El cuerpo es lo que el modelo no sabe o hace mal sin ayuda: decisiones del proyecto, valores
  comprobados, trampas. No explica lo que cualquier modelo ya sabe.
- Menos de 500 líneas. Lo extenso va en archivos aparte que se leen solo cuando toca.
- Afirmar solo lo verificado; lo demás se marca «no verificado».
- `disable-model-invocation: true` para lo que tiene efectos externos (desplegar).

**Agente** (`.claude/agents/<nombre>.md`):

- La `description` decide cuándo se delega en él: responsabilidad y disparadores.
- Herramientas mínimas: `tools` (lista cerrada) para quien solo revisa u orquesta, o
  `disallowedTools` para quitar lo que no debe usar. Aquí ocho agentes llevan
  `disallowedTools: Agent`: hacen el trabajo, no lo vuelven a delegar.
- El cuerpo es su manual: qué entrega, cómo comprueba su trabajo, qué skills consultar y qué no hace.
- `model: inherit` salvo motivo medido para otra cosa.

**Mejorar una skill**: reunir tres o cuatro peticiones reales, ver qué hace el modelo con y sin
ella, y corregir la skill donde falle. Cambiar la descripción si no se activa cuando debe o se
activa cuando no. Comprobar el formato con `npm run env:check`.

## 4. Peticiones al usuario

Preguntar solo lo que es decisión suya y bloquea el trabajo; una pregunta cada vez, con las
opciones y la recomendada. Cuando se pide aprobación, nombrar la acción y su destino en palabras llanas.
