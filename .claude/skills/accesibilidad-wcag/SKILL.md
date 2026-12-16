---
name: accesibilidad-wcag
description: Accesibilidad WCAG 2.2 nivel AA en sitios con 3D y animación - canvas decorativo o con alternativa, teclado y foco, movimiento reducido, contraste, lectores de pantalla y pruebas con axe. Usar al construir o revisar cualquier interfaz, al añadir una escena o animación, o al auditar accesibilidad.
---

# Accesibilidad (WCAG 2.2 AA)

## Principio para sitios 3D

Todo lo que el sitio dice está en el DOM como HTML semántico. El canvas es decoración:
`pointer-events: none` y fuera del árbol de accesibilidad. Si la escena comunica algo que el
texto no dice, falta texto. Si el visitante debe actuar sobre la escena, los controles son HTML
(botones, radios, enlaces) y la escena responde.

## Lista comprobada en la demo

| Requisito | Cómo se cumple | Dónde |
|---|---|---|
| Saltar al contenido | Enlace `.skip-link` como primer elemento enfocable | `src/app/layout.tsx` |
| Idioma | `<html lang="es">` | `src/app/layout.tsx` |
| Estructura | Un `h1`, encabezados en orden, `header` / `main` / `footer` / `nav` | secciones |
| Navegar el hero con teclado | Lista de capítulos con botones y `aria-current="step"`; al enfocar un capítulo fuera de pantalla, se desplaza hasta él | `StoryHero.tsx` |
| Elegir acabado | `<fieldset>` con radios nativos | `StoryHero.tsx` |
| Foco visible | `:focus-visible` con contorno de alto contraste | `globals.css` |
| Movimiento reducido | Sin scroll suave, sin tweens, sin escena; póster y capítulos apilados | `MotionRoot.tsx`, `StoryHero.tsx`, variante `still` |
| Pantalla pequeña, móvil tumbado, zoom al 200 % | Si el capítulo más alto no cabe en el escenario fijo, el héroe es contenido normal: nada queda cortado ni fuera del alcance del scroll (1.4.10, 1.4.4) | `SMALL_STAGE` en `src/lib/story.ts`, variante `still`; `tests/e2e/viewports.spec.ts` |
| Sin JavaScript, o con él si la app no arranca | Mismo resultado solo con CSS: `<html>` sin `data-js` | `src/lib/boot.ts`, `theme.css`, `story.css` |
| Tamaño de lo que se pulsa | 44 px los controles (botones, carril, acabados); 24 px los enlaces de texto (WCAG 2.2, 2.5.8) | `globals.css`, `story.css`; prueba en `tests/e2e/a11y.spec.ts` |
| Tarjetas de la ficha | Cada una con su `h3`; la cifra que cuenta va oculta a la tecnología de apoyo y repetida como texto fijo | `Specs.tsx` |
| Contraste | AA en reposo y durante las animaciones (opacidad mínima 0,42 en texto grande) | `MotionRoot.tsx` |
| Contraste del texto que va sobre la escena | El objeto se encuadra fuera del texto y un velo del color de la página cubre lo que quede detrás; medido contra los píxeles dibujados | `stageFrame`, `story.css`; `npm run legibility` |
| Reflow | Sin scroll horizontal en escritorio ni móvil | prueba `horizontalOverflow` |
| Nada depende solo del color | Estado activo con `aria-current` y forma, no solo color | `story.css` |

## Pruebas

- **Automáticas**: `tests/e2e/a11y.spec.ts` ejecuta axe con las etiquetas WCAG 2.0, 2.1 y 2.2
  (A y AA) en el modo completo y en el estático. Axe detecta una parte de los problemas, no todos.
- **Contraste sobre el canvas**: axe no lo puede calcular. `npm run legibility` (después de
  `npm run build`) mide cada línea de texto del héroe y de la cabecera contra lo que se dibuja
  detrás, en diez tamaños de pantalla y nueve puntos del scroll; `--poster` repite la medida con
  la escena sin descargar. Código de salida 1 si algo baja de 4,5:1 (3:1 en texto grande).
  Ejecutarlo al cambiar el texto, el velo, la cámara o los colores del héroe. No cubre el
  contraste de lo que no es texto (1.4.11).
- **Teclado**, a mano en cada entrega: Tab de principio a fin sin trampas, orden lógico, foco
  siempre visible, todo lo pulsable se activa con Enter o Espacio.
- **Zoom**: 200 % de texto y 320 px de ancho sin pérdida de contenido. Con un escenario fijo,
  «sin pérdida» incluye que nada quede fuera del alcance del scroll.
- **Lector de pantalla**: no hay ninguno en el contenedor de la nube, así que **no está
  verificado aquí**. Antes de publicar, recorrer la página con VoiceOver o NVDA.

## Errores frecuentes en sitios 3D

- Texto dibujado dentro del canvas: no existe para el lector de pantalla ni para el buscador.
- Controles hechos con `div` y `onClick`: usar `button`.
- Secuestrar el scroll (cambiar su velocidad o dirección, bloquearlo): desorienta y marea.
  El scroll suave se desactiva con movimiento reducido.
- Animaciones que parpadean más de tres veces por segundo.
- Contenido que solo aparece al pasar el ratón.
- Texto que durante una animación baja de contraste hasta ser ilegible.
- Texto sobre la escena que se lee en el tamaño de pantalla en que se diseñó y no en los demás:
  el objeto se mueve con el scroll y con la proporción de la ventana. Se mide, no se mira.
- Un bloque fijo a pantalla completa con más contenido del que cabe: lo que sobra no se alcanza.
- Autoplay con sonido.
- Contenido oculto por CSS que solo JavaScript revela: si el script falla, desaparece.

## Cuando la escena sí es contenido

Un configurador o una visita 3D necesita, además: alternativa textual de lo que se ve, controles
HTML para cada acción, anuncio de los cambios en una región `aria-live`, y una vista alternativa
(galería de imágenes) para quien no puede usar WebGL.

## Referencias incluidas

En `.claude/references/web-quality-skills/skills/accessibility/` (inglés,
fijadas por commit): `SKILL.md`, `references/WCAG.md` (criterios) y `references/A11Y-PATTERNS.md`
(foco en modales, pestañas ARIA, regiones vivas, formularios).
