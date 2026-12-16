# Legibilidad del texto sobre la escena

Medidas de contraste del texto del héroe y de la cabecera sobre lo que realmente se dibuja
detrás, en la demo (`apps/demo`) y en la plantilla del plugin de Hermes. Todas se ejecutaron el
2026-12-16 en el contenedor de la sesión: Chromium de Playwright 1.63.0 con WebGL por software
(sin GPU).

## 1. Método y límites

Las dos herramientas hacen lo mismo:

1. Colocan la página en un punto del scroll y esperan a que la escena y el texto se asienten.
2. Localizan cada línea de texto visible del héroe, del aviso de scroll y de la cabecera: caja,
   color, tamaño, grosor y opacidad heredada.
3. Hacen transparente el texto, fotografían la página y cortan la caja de cada línea en
   baldosas de 6 px. Mezclan el color del texto sobre el color medio de cada baldosa: la peor
   baldosa es el contraste de la línea.
4. Repiten con una segunda fotografía, porque el objeto sigue girando, y se quedan con el peor
   valor.

Criterio: WCAG 2.2, 1.4.3. Texto normal, 4,5:1; texto grande (24 px o más, o 18,66 px o más
en negrita), 3:1. Una **medida** es un punto del scroll en un tamaño de pantalla, y su valor es
el de la peor línea de ese punto.

Límites que valen para todo el documento:

- WebGL por software: los píxeles son los mismos en cualquier máquina, pero una GPU real
  suaviza los bordes de forma algo distinta. Sin verificar en una GPU real.
- Solo Chromium. Solo la paleta, los textos y la tipografía de ejemplo de cada proyecto.
- Solo texto: el contraste de bordes, iconos y controles (1.4.11) no se mide.
- El promedio de una baldosa de 6 px puede esconder un punto brillante más pequeño que ella.
- Son herramientas de diagnóstico que leen píxeles; no forman parte del control de calidad
  automático (`.claude/rules/pruebas.md`).

## 2. Demo (`apps/demo`)

Herramienta: `npm run legibility` (`scripts/legibility.mjs`, dentro de la app). No mide las
pantallas donde el héroe está en modo estático: ahí el texto va sobre el fondo liso de la
página, que ya comprueba axe (`tests/e2e/a11y.spec.ts`).

### 2.1 Antes del arreglo del encuadre

Compilación anterior a ADR-0012, medida con la primera versión de esta herramienta (el mismo
método). 12 tamaños × 14 puntos del scroll:

| Pantalla | Medidas | Por debajo | Peor valor | Dónde |
|---|---|---|---|---|
| 1440 × 900 | 14 | 1 | 1,85 (mínimo 3) | «Latón macizo, torneado pieza…», progreso 0,52 |
| 1024 × 768 | 14 | 7 | 1,72 (mínimo 4,5) | «Al alinearse forman un disco…», progreso 0,3 |
| 1280 × 800 | 14 | 1 | 1,83 (mínimo 4,5) | «Cada anillo se mecaniza por…», progreso 0,52 |
| 1920 × 1080 | 14 | 0 | 7,33 (mínimo 4,5) | «Proceso», progreso 0 |
| 1366 × 768 | 14 | 1 | 1,66 (mínimo 3) | «Latón macizo, torneado pieza…», progreso 0,52 |
| 1280 × 1024 | 14 | 6 | 1,85 (mínimo 4,5) | «Al alinearse forman un disco…», progreso 0,3 |
| 1180 × 820 | 14 | 6 | 1,59 (mínimo 4,5) | «Cada anillo se mecaniza por…», progreso 0,52 |
| 1366 × 1024 | 14 | 3 | 2,05 (mínimo 4,5) | «Cada anillo se mecaniza por…», progreso 0,52 |
| 768 × 1024 | 14 | 0 | 7,69 (mínimo 4,5) | «Ficha técnica», progreso 0 |
| 820 × 1180 | 14 | 0 | 7,35 (mínimo 4,5) | «Manifiesto», progreso 0 |
| 412 × 915 | 14 | 0 | 8,06 (mínimo 4,5) | «Espejo cálido que envejece c…», progreso 0,78 |
| 360 × 640 | 14 | 7 | 1,01 (mínimo 4,5) | «Orbe Atelier · Astrolabio N.…», progreso 0,1 |
| **Total** | **168** | **32** | 1,01 | |

De las 32 medidas por debajo, 28 eran de texto normal y 4 de texto grande. La causa y el
arreglo están en `docs/errores-conocidos.md` («El objeto 3D queda debajo del texto…») y en
`docs/decisiones/0012-encuadre-desde-el-sitio-medido.md`.

### 2.2 Después

Compilación final, la misma que pasó el control de calidad. Los mismos 12 tamaños y 14 puntos:

```bash
npm run legibility -- \
  --sizes 1440x900,1280x800,1920x1080,1366x768,1280x1024,1024x768,1180x820,1366x1024,768x1024,820x1180,412x915,360x640 \
  --stops 0,0.1,0.2,0.3,0.37,0.45,0.52,0.58,0.63,0.7,0.78,0.85,0.92,1
```

| Pantalla | Medidas | Por debajo | Peor valor | Dónde |
|---|---|---|---|---|
| 1440 × 900 | 14 | 0 | 8,06 (mínimo 4,5) | «Desplázate» (aviso de scroll), progreso 0 |
| 1280 × 800 | 14 | 0 | 8,06 (mínimo 4,5) | «Desplázate» (aviso de scroll), progreso 0 |
| 1920 × 1080 | 14 | 0 | 8,08 (mínimo 4,5) | «Desplázate» (aviso de scroll), progreso 0 |
| 1366 × 768 | 14 | 0 | 8,07 (mínimo 4,5) | «Desplázate» (aviso de scroll), progreso 0 |
| 1280 × 1024 | 14 | 0 | 8,06 (mínimo 4,5) | «Desplázate» (aviso de scroll), progreso 0 |
| 1024 × 768 | 14 | 0 | 7,8 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 1180 × 820 | 14 | 0 | 8,01 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,92 |
| 1366 × 1024 | 14 | 0 | 8,06 (mínimo 4,5) | «Desplázate» (aviso de scroll), progreso 0 |
| 768 × 1024 | 14 | 0 | 7,74 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 820 × 1180 | 14 | 0 | 7,78 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 412 × 915 | 14 | 0 | 8,04 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,78 |
| 360 × 640 | 14 | 0 | 7,99 (mínimo 4,5) | «Acabado» (capítulo), progreso 0,85 |
| **Total** | **168** | **0** | 7,74 | |

Otros tamaños, con los puntos por defecto de la herramienta:

| Pantalla | Medidas | Por debajo | Peor valor | Dónde |
|---|---|---|---|---|
| 412 × 785 | 9 | 0 | 8,04 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 390 × 664 | 9 | 0 | 8,05 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 375 × 548 | 9 | 0 | 8,06 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 320 × 616 | 9 | 0 | 8,06 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 900 × 1000 | 9 | 0 | 7,96 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 932 × 430 | 9 | 0 | 8,02 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 800 × 416 | 9 | 0 | 7,99 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 1 |
| **Total** | **63** | **0** | 7,96 | |

Con el póster en lugar de la escena (`--poster`, que retiene el código 3D), tamaños y puntos
por defecto:

| Pantalla | Medidas | Por debajo | Peor valor | Dónde |
|---|---|---|---|---|
| 1440 × 900 | 9 | 0 | 8,07 (mínimo 4,5) | «Manifiesto» (cabecera), progreso 0 |
| 1280 × 800 | 9 | 0 | 8,07 (mínimo 4,5) | «Manifiesto» (cabecera), progreso 0 |
| 1024 × 768 | 9 | 0 | 8,07 (mínimo 4,5) | «Manifiesto» (cabecera), progreso 0 |
| 1180 × 820 | 9 | 0 | 8,07 (mínimo 4,5) | «Manifiesto» (cabecera), progreso 0 |
| 900 × 1000 | 9 | 0 | 7,91 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 820 × 1180 | 9 | 0 | 7,73 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 768 × 1024 | 9 | 0 | 7,69 (mínimo 4,5) | «Ficha técnica» (cabecera), progreso 0 |
| 412 × 915 | 9 | 0 | 8,06 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 390 × 664 | 9 | 0 | 8,05 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| 360 × 640 | 9 | 0 | 8,05 (mínimo 4,5) | «Espejo cálido que envejece c…» (capítulo), progreso 0,88 |
| **Total** | **90** | **0** | 7,69 | |

### 2.3 Cabecera después del primer scroll, peor caso

La página de la demo es oscura, así que nada claro pasa bajo la cabecera. Para medir el peor
caso se colocó una hoja blanca justo debajo de la cabecera, con la página ya desplazada, y se
midió el texto de la cabecera. Se hizo con un script de la sesión que no está en el
repositorio.

| Fondo de la cabecera tras el scroll | 1440 × 900 | 1024 × 768 | 390 × 664 |
|---|---|---|---|
| Color de la página al 74 % (antes) | 3,65 («Manifiesto») | 3,65 («Manifiesto») | 7,45 («Orbe Atelier») |
| Color de la página al 92 % (ahora) | 6,89 («Manifiesto») | 6,89 («Manifiesto») | 14,08 («Orbe Atelier») |

A 390 × 664 la cabecera solo lleva la marca y el botón. El cambio está en
`.site-header[data-scrolled='true']`, en `src/app/globals.css`.

### 2.4 Destellos de la escena: un límite estimado, no medido

La escena lleva 70 destellos (`Sparkles` en `src/components/story/Orrery.tsx`) en posiciones
que cambian en cada carga. Un destello que quede muy cerca de la cámara se dibuja grande y
brillante. Las medidas de arriba no encontraron ninguno detrás del texto, pero no lo
descartan. Por cálculo, a partir del shader de la biblioteca y del recorrido de la cámara:

- Donde el velo del texto tapa el 78 % o más, un destello no baja el contraste de 4,5:1. Eso
  cubre toda la columna de texto salvo su borde exterior.
- En el borde exterior (el último 1,5 % del ancho en formato ancho, o los 10 px de arriba de la
  primera línea en formato apilado), un destello a menos de 0,4 unidades de la cámara podría
  dejar un trozo de línea entre 3:1 y 3,9:1 durante un instante.
- La cámara solo entra en la zona de los destellos en un tramo corto del recorrido, y hace
  falta que uno coincida a esa distancia y detrás de ese borde: muy por debajo de una carga de
  cada mil.

Es una estimación: no se ha observado ni medido. Por eso no figura en
`docs/errores-conocidos.md` y no se cambió el código.

## 3. Plantilla del plugin de Hermes

Herramienta: `hermes/tests/hero-contrast.mjs`, sobre un sitio creado con `scaffold.py` (marca
«Acme», paleta y textos por defecto) y compilado. Mide también los diseños estáticos, porque
ahí el lienzo sigue detrás del primer texto.

### 3.1 Fallos observados y arreglos

Cada uno tiene su entrada, con causa y arreglo, en `docs/errores-conocidos.md`, sección «Plugin
de Hermes».

| Medida | Resultado | Arreglo |
|---|---|---|
| Primera medida del hero `three`, 3 tamaños × 3 puntos | 3 de 9 por debajo: 4,16 (menú, 1024 × 768), 3,79 y 4,05 (textos, 390 × 664) | Panel detrás del texto, columna de texto y objeto encuadrado en el hueco libre |
| Diseño estático a 844 × 390 | Enlace del menú a 3,97 | Sin sitio para el objeto, no se dibuja |
| Escena real a 1920 × 1080 | Enlace «FAQ» a 4,1: una partícula de polvo detrás | Banda densa en toda la altura del menú |
| Hero `scrub` con fotogramas blancos | Enlace «Process» a 1:1 en tres tamaños | La misma banda, para los tres tipos de hero |
| Lienzo blanco con movimiento reducido | Menú a 3,27 (1440 × 900) y 3,16 (834 × 1112) tras el scroll | Fondo del menú tras el scroll al 92 % |

Cuatro valores bajos de esas pasadas eran falsos: texto que ya había pasado por debajo del menú
fijo y se comparaba con el botón del menú. La herramienta ahora deja fuera el texto tapado por
el menú.

### 3.2 Peor caso: el lienzo pintado de blanco puro

Con `EXTRA_CSS` se pinta el lienzo entero de blanco, dibuje lo que dibuje la escena. Es el fondo
más desfavorable posible para un texto claro. Todo lo que sigue es de la compilación final.

Hero fijado (movimiento normal), 14 tamaños × 3 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 1440 × 900 | 3 | 0 | 5,93 | 5,15 | 5,13 |
| 1280 × 800 | 3 | 0 | 5,82 | 5,01 | 5,13 |
| 1920 × 1080 | 3 | 0 | 6,03 | 5,34 | 5,13 |
| 1024 × 768 | 3 | 0 | 5,71 | 4,93 | 5,15 |
| 1180 × 820 | 3 | 0 | 5,84 | 5,04 | 5,13 |
| 820 × 1180 | 3 | 0 | 5,89 | — | 6,69 |
| 768 × 1024 | 3 | 0 | 5,89 | — | 6,69 |
| 412 × 915 | 3 | 0 | 5,71 | — | 6,69 |
| 390 × 664 | 3 | 0 | 5,42 | — | 6,69 |
| 360 × 640 | 3 | 0 | 5,36 | — | 6,69 |
| 834 × 1112 | 3 | 0 | 5,89 | 6,1 | 5,15 |
| 1024 × 1366 | 3 | 0 | 5,94 | 6,1 | 5,15 |
| 850 × 600 | 3 | 0 | 5,66 | 6,06 | 5,15 |
| 800 × 600 | 3 | 0 | 5,66 | — | 6,69 |
| **Total** | **42** | **0** | mín. 5,36 | mín. 4,93 | mín. 5,13 |

Movimiento reducido (diseño estático), 7 tamaños × 5 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 1440 × 900 | 5 | 0 | 5,83 | — | 5,13 |
| 1024 × 768 | 5 | 0 | 5,71 | — | 5,15 |
| 820 × 1180 | 5 | 0 | 5,78 | — | 6,69 |
| 390 × 664 | 5 | 0 | 5,54 | — | 6,69 |
| 834 × 1112 | 5 | 0 | 5,77 | — | 5,15 |
| 1920 × 1080 | 5 | 0 | 5,81 | — | 5,13 |
| 1280 × 800 | 5 | 0 | 5,82 | — | 5,13 |
| **Total** | **35** | **0** | mín. 5,54 | — | mín. 5,13 |

Pantallas pequeñas (diseño estático), 8 tamaños × 5 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 667 × 375 | 5 | 0 | 5,78 | — | 6,69 |
| 844 × 390 | 5 | 0 | 5,8 | — | 6,07 |
| 360 × 560 | 5 | 0 | 5,6 | — | 6,69 |
| 375 × 548 | 5 | 0 | 5,6 | — | 6,69 |
| 320 × 568 | 5 | 0 | 5,6 | — | 6,69 |
| 932 × 430 | 5 | 0 | 5,8 | — | 5,32 |
| 1280 × 540 | 5 | 0 | 5,7 | — | 5,32 |
| 700 × 500 | 5 | 0 | 5,82 | — | 6,69 |
| **Total** | **40** | **0** | mín. 5,6 | — | mín. 5,32 |

### 3.3 Hero de fotogramas con fotogramas blancos

Hero `scrub` con una secuencia de tres fotogramas blancos generada para la prueba.

Hero fijado, 4 tamaños × 3 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 1440 × 900 | 3 | 0 | 5,93 | 5,15 | 5,13 |
| 1024 × 768 | 3 | 0 | 5,71 | 4,93 | 5,15 |
| 834 × 1112 | 3 | 0 | 5,89 | 6,1 | 5,15 |
| 390 × 664 | 3 | 0 | 5,42 | — | 6,69 |
| **Total** | **12** | **0** | mín. 5,42 | mín. 4,93 | mín. 5,13 |

Diseño estático, 4 tamaños × 3 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 844 × 390 | 3 | 0 | 5,77 | — | 5,15 |
| 360 × 560 | 3 | 0 | 5,6 | — | 6,69 |
| 667 × 375 | 3 | 0 | 5,67 | — | 6,69 |
| 1280 × 540 | 3 | 0 | 5,7 | — | 5,32 |
| **Total** | **12** | **0** | mín. 5,6 | — | mín. 5,15 |

### 3.4 Escena real

Hero `three` tal como sale de la plantilla.

Hero fijado, 14 tamaños × 5 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 1440 × 900 | 5 | 0 | 6,23 | 5,51 | 6,07 |
| 1280 × 800 | 5 | 0 | 6,09 | 5,42 | 6,07 |
| 1920 × 1080 | 5 | 0 | 6,34 | 5,64 | 6,07 |
| 1024 × 768 | 5 | 0 | 6,09 | 5,41 | 6,08 |
| 1180 × 820 | 5 | 0 | 6,09 | 5,34 | 6,06 |
| 820 × 1180 | 5 | 0 | 6,1 | — | 6,69 |
| 768 × 1024 | 5 | 0 | 6,12 | — | 6,69 |
| 412 × 915 | 5 | 0 | 6,12 | — | 6,69 |
| 390 × 664 | 5 | 0 | 6,12 | — | 6,69 |
| 360 × 640 | 5 | 0 | 5,71 | — | 6,69 |
| 834 × 1112 | 5 | 0 | 6,07 | 6,13 | 6,06 |
| 1024 × 1366 | 5 | 0 | 6,06 | 6,13 | 6 |
| 850 × 600 | 5 | 0 | 6,12 | 6,13 | 6,03 |
| 800 × 600 | 5 | 0 | 5,88 | — | 6,69 |
| **Total** | **70** | **0** | mín. 5,71 | mín. 5,34 | mín. 6 |

Movimiento reducido, 7 tamaños × 5 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 1440 × 900 | 5 | 0 | 5,83 | — | 6,07 |
| 1024 × 768 | 5 | 0 | 5,82 | — | 6,07 |
| 820 × 1180 | 5 | 0 | 5,78 | — | 6,69 |
| 390 × 664 | 5 | 0 | 5,89 | — | 6,69 |
| 834 × 1112 | 5 | 0 | 5,77 | — | 5,79 |
| 1920 × 1080 | 5 | 0 | 5,81 | — | 6,04 |
| 1280 × 800 | 5 | 0 | 5,84 | — | 6,07 |
| **Total** | **35** | **0** | mín. 5,77 | — | mín. 5,79 |

Pantallas pequeñas, 8 tamaños × 5 puntos:

| Pantalla | Medidas | Por debajo | Textos del hero | Aviso de scroll | Menú |
|---|---|---|---|---|---|
| 667 × 375 | 5 | 0 | 5,78 | — | 6,69 |
| 844 × 390 | 5 | 0 | 5,8 | — | 6,07 |
| 360 × 560 | 5 | 0 | 5,89 | — | 6,69 |
| 375 × 548 | 5 | 0 | 5,9 | — | 6,69 |
| 320 × 568 | 5 | 0 | 5,87 | — | 6,69 |
| 932 × 430 | 5 | 0 | 5,86 | — | 6,09 |
| 1280 × 540 | 5 | 0 | 5,89 | — | 6,09 |
| 700 × 500 | 5 | 0 | 5,84 | — | 6,69 |
| **Total** | **40** | **0** | mín. 5,78 | — | mín. 6,07 |

En las tablas, «—» significa que esa zona no existe o no es visible en ese tamaño (el aviso de
scroll solo aparece con el hero fijado y a partir de 52 rem de ancho).

### 3.5 Lo que no se midió

- Paletas claras o con poco contraste entre texto y fondo: el panel y la banda usan el color de
  fondo de la página, así que el resultado depende de la paleta.
- Otros textos, otra tipografía y otros idiomas.
- Secuencias de fotogramas reales (solo fotogramas blancos) y modelos GLB propios.
- El hero `static` no tiene lienzo: su texto va sobre el fondo de la página.

## 4. Cómo repetirlo

Demo, desde `apps/demo`:

```bash
npm run build && npm run legibility
```

Plantilla de Hermes, desde `hermes/` (los pasos completos están en su `README.md`):

```bash
SITE=/tmp/sitio node tests/hero-contrast.mjs \
  --sizes 1440x900,390x664 --stops 0,0.5,1 --out /tmp/contraste
```

Las dos órdenes terminan con código 1 si alguna línea queda por debajo de su mínimo. Con
`--shots` guardan una captura de cada medida: una medida baja que no se repite puede ser una
partícula, y se ve en la captura.
