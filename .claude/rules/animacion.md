---
paths:
  - "apps/*/src/components/motion/**"
  - "apps/*/src/lib/gsap.ts"
  - "apps/*/src/lib/scroll.ts"
  - "apps/*/src/app/**/*.css"
---

# Al tocar movimiento o estilos

Procedimiento completo: skill `animacion-scroll`. Lo que no se rompe:

- Todo tween vive dentro de `gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', …)` y su
  limpieza devuelve el DOM a un estado legible.
- El CSS no oculta contenido a la espera de JavaScript. Única excepción: lo que cuelga de la
  variante `still` (el hero), que se muestra entero cuando `<html>` no lleva `data-js`
  (`src/lib/boot.ts`). Sin script, o si el script no arranca, todo se lee.
- Nada que provoque layout. GSAP anima `transform`, `opacity` y `stroke-dashoffset`; las
  transiciones CSS, además, color, borde, `background-size` y un `filter` breve en el cambio de
  capítulo.
- `useGSAP` con `dependencies` lleva siempre `revertOnUpdate: true`.
- No se secuestra el scroll: ni se bloquea ni cambia de dirección.
- La lista de pantallas pequeñas existe dos veces: en la variante `still` de `src/app/theme.css`
  y en `SMALL_STAGE` (`src/lib/story.ts`). Se cambian a la vez y después de medir (ADR-0013);
  `tests/unit/small-stage.test.ts` falla si dejan de coincidir.
- Un ajuste dentro de `@media` se escribe después de la regla base que corrige: con la misma
  especificidad gana la última.
- El velo del texto del héroe cubre el escenario entero. Una capa translúcida que termina dentro
  del escenario deja una línea recta en el fondo.
- El texto cuya opacidad depende del scroll no baja de un contraste de 3:1; las entradas breves
  terminan siempre en opacidad 1.
- Un efecto nuevo se añade como patrón con atributo `data-*` en `MotionRoot` y se documenta en
  `docs/patrones-animacion.md`; no como componente cliente por sección.
- Colores, tipografías y curvas salen de los tokens de `src/app/theme.css`. Dos excepciones que
  existen hoy: los `rgb(… / alfa)` de `globals.css` y `story.css` repiten a mano el color de un
  token con otra opacidad, y la escena y el póster llevan sus colores como constantes. Al cambiar
  un token, buscar su valor en esos archivos.
