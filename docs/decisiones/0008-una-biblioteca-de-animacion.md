# ADR-0008 — Una sola biblioteca de animación: GSAP

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
El stack propuesto incluía GSAP con ScrollTrigger y también Motion. Las dos resuelven animación de
interfaz; cada una añade peso y una forma distinta de coordinar el movimiento.

## Decisión
Todo el movimiento del DOM usa GSAP 3 con ScrollTrigger y `@gsap/react`; Lenis aporta el scroll
suave. Motion **no** se instala. Las microinteracciones simples se hacen con transiciones CSS.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| GSAP + Motion | Dos motores de animación, más JavaScript inicial y dos modelos mentales |
| Solo Motion | El guion por scroll con scrub y pin está más maduro en ScrollTrigger |
| Solo CSS (scroll-driven animations) | Soporte desigual entre navegadores; sin puente con la escena 3D |

## Consecuencias
Un único punto (`MotionRoot`) registra todos los efectos y los desmonta juntos. La licencia de
GSAP no es MIT: es la licencia estándar «sin coste» de su autor. Cuando se tomó esta decisión
su texto no se había leído; se leyó después (2026-12-16) y permite el uso en sitios web, también
comerciales. Resumen y límites: `docs/componentes-terceros.md`.

## Evidencia
La demo implementa aparición, contadores, texto por palabras, trazos SVG, líneas y foco de puntero
con GSAP, y pasa el e2e en modo normal, con movimiento reducido y sin JavaScript.

## Cuándo revisarla
Si un proyecto necesita animaciones de entrada y salida ligadas al ciclo de vida de componentes de
React (transiciones de ruta, listas reordenables), donde Motion encaja mejor.
