---
name: arquitectura-web3d
description: Arquitectura de software para sitios web con 3D en tiempo real - capas contenido/movimiento/escena, límites servidor-cliente, flujo de datos del scroll a la escena, modos de degradación, criterio para añadir dependencias y registro de decisiones (ADR). Usar al diseñar la estructura de un proyecto, elegir tecnologías o revisar una decisión técnica.
---

# Arquitectura de un sitio web 3D

Implementación de referencia: `apps/demo` (ver `docs/arquitectura.md` en la raíz del repositorio).

## Principio

El contenido es HTML generado en el servidor. El 3D y el movimiento son una **mejora** que se
añade encima cuando el dispositivo puede y el visitante quiere. Así el sitio se indexa, se lee
con lector de pantalla y carga rápido aunque la escena falle.

## Tres capas

| Capa | Qué es | Dónde corre | Se comunica por |
|---|---|---|---|
| Contenido | Secciones, textos, navegación | Componentes de servidor | Atributos `data-*` |
| Movimiento | Scroll suave, apariciones y contadores de la página; pista y capítulos del hero | Dos componentes cliente: `MotionRoot` (página, en el layout raíz) y `StoryHero` (hero) | `MotionRoot` lee los `data-*`; el ScrollTrigger de `StoryHero` escribe en el almacén |
| Escena | Canvas WebGL | Chunk cargado en diferido | Lee el almacén en cada fotograma |

**Almacén compartido** (`src/lib/progress-store.ts`): un objeto mutable fuera de React.
ScrollTrigger y el puntero escriben; el bucle de render lee y amortigua. React solo se entera
cuando cambia algo discreto (el capítulo activo). Si el progreso fuese estado de React, el árbol
se volvería a renderizar 60 veces por segundo.

```
scroll ─▶ ScrollTrigger ─▶ storyProgress.target ─▶ useFrame (amortigua) ─▶ cámara y objetos
                         └▶ setActive(capítulo) solo cuando cambia ─▶ textos y navegación
```

## Modos

Un sitio 3D tiene varios modos y todos son producto, no casos de error:

| Modo | Cuándo | Qué se ve |
|---|---|---|
| Completo | WebGL disponible, sin preferencia de movimiento reducido | Escena en tiempo real ligada al scroll |
| Estático | Movimiento reducido, sin WebGL, ahorro de datos, contexto perdido, error de la escena | Póster y capítulos apilados. En los tres primeros casos three.js ni se descarga; en los dos últimos ya estaba descargado |
| Sin la aplicación | JavaScript desactivado, un chunk propio que no carga o la app no arranca a tiempo | Lo mismo que el estático, resuelto solo con CSS: `<html>` sin `data-js` (guardián de arranque, `src/lib/boot.ts`). Si la app llega tarde, se queda en estático |

La decisión se toma con `useSyncExternalStore` (`src/lib/use-capabilities.ts`), no con
`useEffect` + `setState`: evita un render extra y el error de hidratación.

## Decisiones que hay que tomar y registrar

| Decisión | Opciones | Criterio |
|---|---|---|
| Hero | 3D en tiempo real · secuencia de fotogramas · imagen | Interactividad y peso frente a fotorrealismo (skills `escena-3d`, `hero-cinematografico`) |
| Render | Export estático · servidor Next | Estático mientras no haga falta lógica por petición: más barato, más seguro, alojable en cualquier sitio |
| Contenido | Archivos en el repo · CMS | CMS solo si alguien que no programa va a editar |
| Estado | Almacén mutable + `useSyncExternalStore` · Zustand | Biblioteca solo cuando varias vistas comparten estado discreto |
| Backend | Ninguno · funciones · API propia | Skill `integracion-apis` |

Cada decisión costosa de revertir se escribe como ADR en `docs/decisiones/` con la plantilla
`templates/adr.md`: contexto, decisión, alternativas descartadas, consecuencias y evidencia.

## Criterio para añadir una dependencia

Antes de `npm install`, responder por escrito (en el ADR o en el PR):

1. ¿Qué necesidad real cubre que no cubran la plataforma o lo ya instalado?
2. ¿Cuánto pesa en el bundle del cliente y en qué chunk cae?
3. ¿Qué licencia tiene y es compatible con uso comercial?
4. ¿Está mantenida (última versión, incidencias abiertas) y es compatible con las versiones fijadas?
5. ¿Qué pasa si desaparece? ¿Se puede sustituir?

Estado del stack de partida (detalle en `docs/decisiones/`):

| Tecnología | Estado | Motivo |
|---|---|---|
| Next.js, React, TypeScript, Tailwind CSS | En uso | Base del estudio |
| three, React Three Fiber, Drei | En uso; `three` fijado en versión exacta | Ver ADR sobre la versión de three |
| GSAP + ScrollTrigger, Lenis | En uso | Movimiento ligado al scroll |
| Motion | No instalada | GSAP y CSS cubren lo necesario; dos motores de animación duplican peso y criterio |
| Vitest, Playwright, axe | En uso | Pruebas |
| Blender | No instalado en la nube | Herramienta de escritorio; el pipeline de modelos está en la skill `modelos-3d` |
| Figma | Conector oficial, opcional | Depende del plan del usuario |
| Vercel | Sin configurar | Desplegar requiere autorización expresa |

## Estructura de carpetas

```
apps/<sitio>/
  src/app/            rutas, layout, metadatos, CSS global y tokens
  src/components/
    site/             cabecera, pie, marca, BootMark (avisa al guardián de arranque)
    sections/         secciones de contenido (servidor)
    story/            hero: orquestador cliente, canvas, escena, póster
    motion/           MotionRoot
  src/lib/            lógica pura y almacenes (sin JSX): math, story, geometry, capabilities, boot
  scripts/            servidor de vista previa, cabeceras, capturas, Lighthouse
  tests/unit/         Vitest sobre src/lib
  tests/e2e/          Playwright sobre el export de producción
  docs/               brief, diseño, informe del sitio
```

La lógica que decide qué se ve (poses, cámara, capítulos) vive en `src/lib` como funciones
puras: se prueba con Vitest sin navegador y la escena solo la aplica.
