---
name: protocolo-proyecto
description: Protocolo de desarrollo en ocho fases (A–H) con puertas de evidencia para cualquier sitio web 3D del estudio. Usar al empezar un proyecto o un cambio grande, al planificar el trabajo, al repartirlo entre los agentes especializados o al decidir qué toca hacer después.
argument-hint: "[descripción del proyecto o de la fase]"
---

# Protocolo de proyecto (fases A–H)

Cada sitio pasa por las mismas ocho fases. Una fase se cierra cuando existe su **evidencia**
(un archivo, una salida de comando, una captura), no cuando parece terminada. Si falta la
evidencia, la fase sigue abierta y así se dice.

Los documentos de un proyecto viven junto a su código: `apps/<sitio>/docs/`.

| Fase | Qué se hace | Quién | Evidencia que la cierra |
|---|---|---|---|
| **A · Análisis** | Objetivo comercial, público, contenido real disponible, identidad, requisitos funcionales, medida de éxito | `arquitecto-principal`, `director-creativo` | `apps/<sitio>/docs/brief.md` (plantilla en `templates/brief.md`) con las dudas resueltas o marcadas |
| **B · Investigación** | Referencias (solo inspiración), tecnologías y versiones, licencias, restricciones y riesgos | `arquitecto-principal` y el especialista del área | Sección «Investigación» del brief: cada afirmación con su fuente; versiones comprobadas con `npm view` |
| **C · Arquitectura** | Carpetas, componentes, datos, escenas 3D, seguridad, estrategia de pruebas | `arquitecto-principal` (+ `especialista-ciberseguridad`, `ingeniero-backend` si hay API) | `docs/arquitectura.md` del sitio y un ADR por decisión costosa de revertir |
| **D · Diseño** | Concepto, tokens, tipografía, estructura de página, guion del scroll, plan de movimiento, versión estática | `director-creativo` | `apps/<sitio>/docs/diseno.md`; el usuario lo ve antes de construir lo complejo |
| **E · Implementación** | Código modular y tipado, en el orden de abajo | `ingeniero-frontend`, `ingeniero-3d`, `especialista-animacion`, `ingeniero-backend` | Compila, pasa tipos y lint; cada módulo con su prueba |
| **F · Pruebas** | Unitarias, navegador, accesibilidad, revisión visual, seguridad | `ingeniero-qa`, `especialista-ciberseguridad` | Salida real de las pruebas y capturas revisadas |
| **G · Optimización** | Medir, corregir el cuello de botella mayor, volver a medir | `ingeniero-rendimiento` | Cifras antes y después, con el método de medida |
| **H · Entrega** | Documentación, instrucciones de ejecución, informe técnico | `ingeniero-devops`, `arquitecto-principal` | `apps/<sitio>/docs/informe.md` (plantilla en `templates/informe-entrega.md`) y la puerta de calidad en verde |

## Orden de implementación (fase E)

1. Tokens de diseño y tipografías.
2. Página completa con contenido real en componentes de servidor: ya es legible, navegable e indexable.
3. Versión estática del hero (póster): es el fallback y lo primero que se pinta.
4. Escena 3D, cargada en diferido sobre el póster.
5. Movimiento ligado al scroll y microinteracciones.
6. Pruebas de cada modo (completo, movimiento reducido, sin WebGL, sin JavaScript).

Construir el fallback antes que la escena garantiza que nunca queda como tarea pendiente.

## Coordinación de agentes

- La sesión principal coordina: reparte, integra y revisa. No delega la comprensión del problema.
- Delegar cuando el trabajo es independiente y cabe en un encargo cerrado; hacerlo en paralelo
  solo si los encargos no tocan los mismos archivos.
- Cada encargo lleva: objetivo, contexto que el agente no tiene, archivos implicados, restricciones,
  criterio de «hecho» y formato de respuesta. Plantilla en la skill `prompts-y-briefs`.
- Lo que devuelve un agente es un informe, no una verdad: comprobar lo que afirma antes de darlo
  por bueno (leer el diff, ejecutar la prueba).
- Para tareas pequeñas no hace falta ningún agente: se hacen directamente.

## Reglas que no admiten excepción

- No declarar una prueba superada sin haberla ejecutado; pegar la salida real.
- No ocultar errores ni inventar resultados. Lo que no se pudo verificar se escribe como «no verificado» y por qué.
- Pedir autorización antes de: borrar o sobrescribir trabajo ajeno, gastar dinero o créditos,
  usar credenciales, desplegar o publicar cualquier cosa.
- Las referencias visuales inspiran; no se copian diseños, marcas ni recursos de terceros.
- Antes de dar un proyecto por terminado: skill `control-calidad`.

## Cuando el encargo es pequeño

Un cambio acotado (un componente, un ajuste de animación) no necesita las ocho fases escritas:
basta con entender (A), comprobar que no rompe la arquitectura (C), implementarlo (E) y pasar
las pruebas que lo cubren (F). La puerta de calidad sigue siendo obligatoria antes de entregar.
