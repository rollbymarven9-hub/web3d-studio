---
name: animacion-scroll
description: Animación web con GSAP, ScrollTrigger y Lenis - scroll storytelling, apariciones, contadores, parallax, transiciones, microinteracciones y conexión del scroll con la escena 3D, respetando el movimiento reducido. Usar al añadir, ajustar o depurar cualquier animación o efecto ligado al scroll o al puntero.
---

# Animación y scroll (GSAP + ScrollTrigger + Lenis)

Versiones comprobadas: gsap 3.15.1, @gsap/react 2.1.2, lenis 1.3.30.
Implementación de referencia: `apps/demo/src/components/motion/MotionRoot.tsx`.
Catálogo de patrones del estudio: `docs/patrones-animacion.md`.

## Reglas verificadas

1. **Un solo punto de entrada para el movimiento de página.** `MotionRoot`, montado en el layout
   raíz, crea todo lo que no es el hero. Las secciones siguen siendo de servidor y se apuntan con
   atributos: `data-reveal`, `data-count="62"`, `data-words` / `data-word`, `data-draw`,
   `data-grow-x`, `data-spotlight`. El hero tiene su propio componente cliente (`StoryHero`), que
   es quien enlaza el scroll con la escena (regla 6).
2. **Todo el movimiento dentro de `gsap.matchMedia`, y rehecho en cada ruta.**

   ```ts
   const pathname = usePathname();
   useGSAP(() => {
     const media = gsap.matchMedia();
     media.add('(prefers-reduced-motion: no-preference)', () => {
       // Lenis, ScrollTrigger, tweens…
       return () => { /* devolver el DOM a su estado legible */ };
     });
   }, { dependencies: [pathname], revertOnUpdate: true });
   ```
   Con movimiento reducido no se crea ni Lenis ni ningún tween. Si el ajuste cambia en caliente,
   `matchMedia` ejecuta la limpieza. El layout raíz sobrevive a la navegación en cliente: sin la
   dependencia de `pathname`, la página a la que se llega con `<Link>` se queda con los triggers
   de la anterior (medido con una segunda ruta; `docs/errores-conocidos.md`).
3. **El CSS de las secciones no oculta nada.** Los estados iniciales (`opacity: 0`) los pone
   JavaScript y solo a lo que está bajo el pliegue: sin JavaScript, o si el script falla, todo se
   ve. La excepción es el hero, cuyo CSS sí oculta los capítulos que no tocan. Por eso cuelga de
   la variante `still`, que los muestra todos cuando `<html>` no lleva `data-js`: JavaScript
   desactivado, un chunk que no carga o una app que no arranca a tiempo (guardián de arranque,
   `src/lib/boot.ts`). Lo que en el futuro oculte algo por CSS se cuelga de esa misma variante.
4. **Lenis sincronizado con GSAP**, no con su propio bucle:

   ```ts
   const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.11 });
   lenis.on('scroll', ScrollTrigger.update);
   const tick = (time: number) => lenis.raf(time * 1000);
   gsap.ticker.add(tick);
   gsap.ticker.lagSmoothing(0);
   // limpieza: gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy();
   ```
   `anchors: true` hace que los enlaces internos respeten `scroll-padding-top`.
5. **Fijar con CSS, no con `pin`.** El hero es una pista alta con un escenario `position: sticky`.
   ScrollTrigger solo mide el progreso; no reescribe el layout ni hay saltos al recalcular.
6. **El scroll no anima three.js directamente.** `onUpdate` escribe `storyProgress.target`; la
   escena lo amortigua en su propio bucle. `setActive(capítulo)` solo cuando el capítulo cambia.
7. **Nada que provoque layout** (`top`, `width`, `height`, `margin`). GSAP anima `transform` y
   `opacity`, más `stroke-dashoffset` en trazos SVG (`data-draw`) y el texto de los contadores,
   cuyo ancho está reservado. Las transiciones CSS añaden color, borde, `background-size` (el
   subrayado de los enlaces) y un `filter: blur` breve en el cambio de capítulo: repintan, no
   recalculan layout. Un `filter` o `backdrop-filter` animado sobre un área grande se mide antes
   de dejarlo.
8. **`ScrollTrigger.batch`** para apariciones en grupo (una vez, con `stagger`); `scrub` con un
   valor pequeño (0,5–0,6) para lo que acompaña al dedo.
9. **Recalcular cuando cambian las métricas.** `document.fonts.ready.then(() => ScrollTrigger.refresh())`.
10. **Legible en todo momento.** El texto que se «enciende» con el scroll no baja de opacidad
    0,42 (≈ 3,5:1 sobre el fondo de la demo, por encima del 3:1 que WCAG AA pide al texto grande).
    Con otro fondo, recalcular.
11. **`useGSAP`** de `@gsap/react` en vez de `useEffect`: revierte todo al desmontar. Si lleva
    `dependencies`, también `revertOnUpdate: true`: sin él, lo creado con el valor anterior
    sigue vivo hasta desmontar (pasó con el ScrollTrigger del héroe; `docs/errores-conocidos.md`).
    Un manejador de eventos que cree animaciones más tarde (clic, hover) se envuelve con
    `contextSafe`; la demo no tiene ninguno: su `pointermove` solo escribe variables CSS.
12. **Microinteracciones con CSS primero.** `:hover`, `:focus-visible` y transiciones cortas.
    JavaScript solo para lo que CSS no puede (posición del puntero en `--mx` / `--my`).

## Criterio de diseño del movimiento

- Un momento orquestado vale más que diez efectos repartidos. El hero se lleva el protagonismo;
  el resto acompaña.
- El movimiento explica (qué cambió, dónde estoy), no decora.
- Duraciones: 0,2–0,4 s para respuestas a una acción; 0,8–1,2 s para apariciones; el scroll
  ligado no tiene duración, tiene distancia.
- Probar siempre con movimiento reducido y a 4× de ralentización de CPU.

## Dependencias

- **Motion** no está instalada: GSAP y CSS cubren los casos actuales, y dos motores de
  animación duplican peso y criterio. Si un proyecto necesita animación de layout o de
  entrada/salida de componentes React, valorar Motion y registrarlo en un ADR.
- **Licencia de GSAP**: el paquete se publica bajo la «Standard No Charge GSAP License», que no
  es una licencia de código abierto. Permite usarlo sin coste en sitios web, también
  comerciales; prohíbe usarlo en constructores visuales de animación que compitan con Webflow y
  quitar sus avisos. Resumen del texto leído: `docs/componentes-terceros.md`.

## Referencias incluidas

Skills oficiales de GreenSock (inglés, fijadas por commit) en
`.claude/references/gsap-skills/skills/`. Leer solo la que toque.
Contienen frases que recomiendan GSAP frente a otras bibliotecas; aquí GSAP ya está elegido,
así que no afectan, pero no son un criterio neutral para otros proyectos.

| Tema | Archivo |
|---|---|
| API base, easing, `matchMedia` | `gsap-core/SKILL.md` |
| ScrollTrigger: `scrub`, `pin`, `batch` | `gsap-scrolltrigger/SKILL.md` |
| React: `useGSAP`, `contextSafe` | `gsap-react/SKILL.md` |
| Líneas de tiempo | `gsap-timeline/SKILL.md` |
| Rendimiento | `gsap-performance/SKILL.md` |
| Plugins (SplitText, Flip, Observer…) | `gsap-plugins/SKILL.md` |
| Utilidades (`clamp`, `mapRange`, `snap`) | `gsap-utils/SKILL.md` |
