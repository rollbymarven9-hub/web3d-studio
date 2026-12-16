# ADR-0013 — Donde el escenario no puede contener el texto, la historia se muestra estática

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
El escenario del héroe es `position: sticky` y ocupa una pantalla. Un capítulo más alto que esa
pantalla no se puede leer entero: el escenario no se desplaza, así que lo que sobra queda
cortado y no hay forma de llegar a ello.

Medido con el texto de la demo y letra de 16 px, antes del cambio. El contenido es el capítulo
más el hueco de la cabecera y el margen inferior; la fila de la rejilla crecía hasta ese alto y
lo que pasaba del escenario quedaba cortado:

| Pantalla | Alto del escenario | Capítulo más alto | Alto que pedía el contenido |
|---|---|---|---|
| 667 × 375 (móvil en horizontal) | 375 px | 398 px | 526 px |
| 844 × 390 (móvil en horizontal) | 390 px | 294 px | 422 px |
| 568 × 320 | 320 px | 420 px | 548 px |
| 660 × 560 (ventana ancha y estrecha) | 560 px | 501 px | 629 px |
| 280 × 480 | 480 px | 441 px | 501 px |

El mismo caso se da al ampliar la página: un portátil de 1366 px al 200 % es una pantalla de
683 × 325. WCAG 1.4.10 pide que el contenido se pueda leer a 320 px de ancho, y 1.4.4, al 200 %.

## Decisión
- En las pantallas donde el capítulo más alto no cabe, el héroe usa el modo estático que ya
  existía para movimiento reducido y para los fallos (variante `still`): la historia es
  contenido normal que se desplaza, con el póster, sin escena 3D y sin descargar su código.
- Esas pantallas se describen con una lista de `media queries` en `rem`, para que sigan el
  tamaño de letra del visitante:
  1. menos de 26 rem de alto (416 px): no cabe en ningún formato;
  2. formato ancho con menos de 50 rem de ancho (800 px): la columna de texto queda tan
     estrecha que los capítulos crecen;
  3. formato apilado con menos de 34 rem de alto (544 px);
  4. formato apilado con menos de 22,5 rem de ancho (360 px) y menos de 38,5 rem de alto (616 px).
- La lista existe dos veces porque la necesitan dos lenguajes: en `src/app/theme.css` (variante
  `still`, para que la página sea correcta antes de que arranque la aplicación) y en
  `src/lib/story.ts` (`SMALL_STAGE`, que el componente escucha con `useSmallStage()` para no
  montar la escena). Una prueba unitaria falla si dejan de ser idénticas.
- El cambio es en vivo: al girar el móvil o cambiar el tamaño de la ventana, el héroe pasa del
  escenario a la historia estática y vuelve.
- En el escenario, la fila de la rejilla es `minmax(0, 1fr)`: el contenido no puede hacer crecer
  un escenario que no se desplaza.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Reducir la letra hasta que quepa | A 667 × 375 habría que bajar del tamaño legible; y falla otra vez al ampliar |
| Dejar que el escenario crezca con el contenido | Un escenario `sticky` más alto que la pantalla no se puede recorrer: es el fallo |
| Desplazamiento interno en la columna de texto | Scroll dentro del scroll, con la página ya controlada por el desplazamiento |
| Decidirlo solo en JavaScript midiendo los capítulos | La página se vería mal hasta que arrancase la aplicación, y no cubriría el caso sin scripts |
| Recortar el texto en pantallas pequeñas | Quien amplía la página o gira el móvil recibiría menos contenido |

## Consecuencias
- Un móvil en horizontal, un móvil muy estrecho y una página muy ampliada no ven la escena 3D.
  Ven el póster y la historia completa. Es el lado seguro, y es intencionado.
- Los cuatro límites están **medidos, no elegidos**: valen para este texto, estas tipografías y
  estos márgenes. Con otro texto hay que volver a medir y mover la lista en los dos archivos
  (`tests/e2e/viewports.spec.ts`, «cada capítulo cabe en el escenario», es la prueba que avisa).
- Hay una lista duplicada. La prueba unitaria la vigila; no hay forma de compartirla entre CSS
  y TypeScript sin un paso de generación de código.
- Al desmontar la escena, React Three Fiber fuerza la pérdida del contexto WebGL. El componente
  distingue esa pérdida de una avería (`docs/errores-conocidos.md`) para poder volver al
  escenario.

## Evidencia
- `tests/unit/small-stage.test.ts`: la lista del CSS y la de TypeScript son la misma; ocho
  pantallas que deben verse estáticas y trece que deben conservar el escenario.
- `tests/e2e/viewports.spec.ts`: «cada capítulo cabe en el escenario» en los ocho tamaños más
  pequeños que conservan el escenario, a cada lado de los límites; «historia estática y
  completa» en seis tamaños pequeños, sin descarga del código 3D; «girar el móvil: del escenario
  a la historia estática y de vuelta».
- Las medidas de altura de capítulo, antes y después: `docs/errores-conocidos.md`, «Un capítulo
  del héroe queda cortado en pantallas bajas».

## Cuándo revisarla
Al cambiar el texto, la tipografía o los márgenes del héroe (hay que medir otra vez), o si el
escenario deja de ser `sticky`.
