# ADR-0012 — El objeto 3D se encuadra en el sitio que deja el texto, medido en la página

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto
El héroe dibuja el objeto y el texto en la misma pantalla. El encuadre eran tres juegos de
constantes elegidos por proporción (ancho, intermedio, alto): cuánto se desplaza la proyección,
a qué escala y con qué lente. Se habían ajustado mirando los dos tamaños que usan las pruebas
(1440 × 900 y 390 × 844). En los demás, el objeto de latón pulido quedaba debajo del texto.

Medido antes del cambio sobre los píxeles dibujados (168 medidas, 12 tamaños, 14 puntos del
scroll): 32 por debajo de la razón de contraste de WCAG 1.4.3, en 8 de los 12 tamaños. Lo peor:
1,01:1 a 360 × 640 y 1,59:1 a 1180 × 820, con 4,5:1 exigido. A 1024 × 768 fallaban 7 de 14.

Ninguna prueba lo veía. Las de navegador comprueban el estado de la escena, no sus píxeles, y
axe no puede calcular el contraste de un texto que está encima de un `<canvas>`.

## Decisión
- El héroe mide en el DOM lo que la página pone en el escenario además del objeto: borde derecho
  de la columna de texto, línea del índice de capítulos, primera línea de cada capítulo y borde
  inferior de la cabecera (`StageRoom`). Lo hace `StoryHero` con un `ResizeObserver` sobre el
  escenario y cada capítulo, y lo deja en `storyProgress.room`.
- Una función pura, `stageFrame(aspect, room, progress, shot)` en `src/lib/story.ts`, calcula en
  cada fotograma la escala del objeto y el desplazamiento de la proyección. Dos reglas, las
  mismas en los dos ejes:
  1. mientras el objeto se ve entero, tiene que caber entre el texto y el borde opuesto: si la
     ventana es pequeña se dibuja más pequeño (nunca por debajo del 40 % de su escala);
  2. cuando la cámara se acerca y el objeto ya no cabe, la imagen se aparta del texto y el
     objeto sale por el lado contrario de la pantalla, no por debajo de las letras.
- Lo que el objeto puede ocupar en pantalla lo da `objectBounds`: cada anillo gira sobre su
  centro, así que no sale de la esfera de su radio exterior, y la unión de las siete esferas
  vale para cualquier inclinación. Es una cota analítica, sin leer la geometría.
- El objeto no se mueve del origen y la cámara sigue el mismo recorrido en todas las pantallas.
  Lo que cambia es la proyección (`PerspectiveCamera.setViewOffset`), que `Orrery` solo vuelve a
  fijar cuando el encuadre cambia.
- En formato apilado el borde del texto cambia con el capítulo. `copyTopAt` lo mezcla en el
  cambio de capítulo, siempre del lado del capítulo con más sitio: el objeto se aparta antes de
  que llegue un capítulo más alto y solo recupera el sitio cuando ese capítulo se ha ido.
- Solo hay dos cortes de proporción, `23/20` y `4/5`, y son los mismos en el CSS y en
  TypeScript (`WIDE_ASPECT`, `TALL_ASPECT`).
- El velo detrás del texto se queda como red de seguridad, no como composición.
- El rectángulo calculado se publica en `window.__orbe` (`left`, `top`, `right`, `bottom`) para
  que las pruebas comprueben el estado y no los píxeles.

## Alternativas descartadas
| Alternativa | Por qué no |
|---|---|
| Más puntos de corte con constantes ajustadas a mano | Es lo que falló: cada tamaño no probado y cada cambio de texto vuelve a romperlo |
| Oscurecer más el velo hasta tapar el objeto | El texto se leería, pero la página esconde justo lo que enseña |
| Sombra o contorno en el texto | No asegura una razón de contraste sobre los brillos del metal; sería un adorno, no un arreglo |
| Mover el objeto en la escena en vez de la proyección | Cambian la perspectiva y la luz según la pantalla, y el recorrido de cámara deja de ser uno |
| Medir el objeto proyectando su geometría en cada fotograma | Trabajo por fotograma, y no se puede probar sin WebGL; la cota analítica se prueba en Vitest |

## Consecuencias
- El encuadre depende de una medida del DOM. Hasta que el héroe mide se usa `DEFAULT_ROOM`.
- En ventanas estrechas el objeto se ve más pequeño, y en formato apilado cambia de tamaño al
  pasar a un capítulo más alto. Es intencionado.
- La cota es generosa (esferas, no anillos): en algunos planos queda más aire del necesario.
- Cambiar el texto reencuadra solo. No cambia los límites de pantalla pequeña (ADR-0013): esos
  hay que volver a medirlos.
- El contraste se comprueba con `npm run legibility`, que lee píxeles y por eso queda fuera del
  control de calidad automático (`.claude/rules/pruebas.md`). Hay que lanzarlo al tocar el
  encuadre, el velo, los colores o el texto del héroe.

## Evidencia
- `tests/unit/story.test.ts`, grupos «object bounds», «copy edge across chapters» y «stage
  frame»: el objeto no entra en la columna de texto en ningún punto del recorrido, sale por el
  lado contrario cuando la cámara se acerca, y el encuadre no da saltos.
- `tests/e2e/viewports.spec.ts`, «el objeto 3D no queda debajo del texto»: siete tamaños de
  pantalla por seis puntos del scroll, con el rectángulo que publica la escena.
- Contraste sobre píxeles, 168 medidas en 12 tamaños de pantalla: antes, 32 por debajo del
  mínimo (lo peor, 1,01:1); después, ninguna (lo peor, 7,74:1). Comandos y tablas:
  `docs/informes/evidencia/legibilidad-heroe.md`.

## Cuándo revisarla
Si el objeto deja de ser un conjunto de anillos con un centro común (la cota lo supone), si el
texto pasa a otro lado del escenario o si se añade un tercer formato.
