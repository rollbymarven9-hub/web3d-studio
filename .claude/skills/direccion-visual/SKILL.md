---
name: direccion-visual
description: Dirección creativa y diseño UI/UX de nivel premium - concepto, identidad visual, tokens de diseño, tipografía, composición, guion del scroll, sistema de componentes, trabajo con Figma y revisión visual con capturas. Usar al definir o revisar el aspecto de un sitio, crear un sistema de diseño, proponer una identidad o cuando algo se vea genérico.
---

# Dirección visual (UI/UX)

El listón es el de los trabajos que se premian por diseño y ejecución. Se llega por decisiones
específicas para cada encargo, no por acumulación de efectos.

## Proceso

1. **Partir del sujeto.** ¿Qué es, para quién y cuál es el trabajo principal de la página? Los
   materiales, el oficio y el vocabulario del sujeto son la fuente de las decisiones visuales.
   Si el brief no lo dice, proponerlo y confirmarlo.
2. **Una idea central.** Una frase que explique qué hace única esta página. En la demo: «un
   instrumento de latón que se ordena mientras lees». Todo lo demás la sirve.
3. **Sistema de tokens**, antes de dibujar pantallas:
   - Color: 4–6 valores con nombre y función (fondo, texto, apagado, acento…).
   - Tipografía: una o dos familias con papeles claros y una escala.
   - Espaciado, radios y bordes: pocos valores, con criterio de jerarquía.
4. **Estructura.** Comparar dos o tres composiciones en esquemas de texto antes de elegir.
   Decidir la alineación y el ritmo de secciones.
5. **Guion del scroll.** Para el hero: capítulos, qué muestra la escena en cada uno, qué texto
   acompaña y qué ve quien no tiene 3D. La versión estática se diseña, no se improvisa.
6. **Crítica contra lo genérico** (abajo). Cambiar lo que saldría igual para cualquier otro encargo.
7. **Construir** con los tokens en `src/app/theme.css`.
8. **Mirar el resultado.** `npm run capture` genera capturas de escritorio y móvil por capítulo
   en `test-results/shots/`; abrirlas y criticarlas. Quitar un adorno antes de dar por bueno.

El documento de la fase D (`apps/<sitio>/docs/diseno.md`) recoge los puntos 1–5 y se enseña al
usuario antes de implementar lo complejo.

## Crítica contra lo genérico

Señales de página hecha en piloto automático; cada una es legítima solo si responde al encargo:

- Etiquetas en mayúsculas espaciadas sobre cada titular; numeración 01/02/03 sin que haya secuencia.
- Una palabra del titular en cursiva o en otro color.
- Todo en tarjetas idénticas con el mismo radio y la misma sombra.
- Aparición «fundido y subir» en cada sección; transición hover en cada tarjeta.
- Flecha «→» al final de cada enlace; cadenas unidas con puntos medios.
- Paletas por defecto: crema con serif y acento terracota; casi negro con un acento ácido.

La guía completa, con el método de trabajo en dos pasadas, está en
`.claude/references/frontend-design/SKILL.md` (Anthropic, Apache-2.0). Leerla
al empezar cualquier propuesta visual.

## Originalidad y derechos

- Las referencias (sitios premiados, marcas) sirven para entender por qué funcionan. No se
  copian composiciones, ilustraciones, logotipos ni textos.
- Tipografías con licencia que permita uso web y autoalojado (por ejemplo SIL OFL); la licencia
  se anota en `src/app/fonts/README.md`.
- Imágenes, vídeos y modelos: propios, generados con autorización del usuario o con licencia
  comprobada. Marcas ficticias en las demos, y se dice que lo son.

## Calidad mínima, sin anunciarla

Responsive hasta 320 px, foco de teclado visible, contraste AA (también durante las
animaciones), movimiento reducido respetado, controles de 44 px como mínimo. Detalle en las skills
`accesibilidad-wcag` y `animacion-scroll`.

## Texto

El texto es diseño. Voz activa, frases concretas, nombres que entiende el visitante. Un botón
dice lo que pasa al pulsarlo. Los errores explican qué ocurrió y cómo arreglarlo.

## Figma

- Si la sesión tiene el conector oficial de Figma (herramientas `mcp__Figma__*`), sirve para
  leer un diseño y llevarlo a código, o para subir una pantalla a Figma. Sus propias
  instrucciones indican qué skill de Figma cargar antes de cada herramienta.
- El conector depende de la cuenta y del plan del usuario; con plan gratuito o asiento de solo
  lectura, Figma limita las llamadas al mes. Comprobarlo antes de planificar un flujo que dependa de él.
- Sin Figma, el sistema de diseño vive en el código: tokens en `theme.css`, componentes
  documentados en `docs/biblioteca-componentes.md`, capturas como revisión.

## Sistema de diseño en código

| Pieza | Dónde |
|---|---|
| Tokens | `src/app/theme.css` (`@theme`) |
| Base y componentes de interfaz | `src/app/globals.css` (`.button`, `.card`, `.stat`…) |
| Hero y escena | `src/app/story.css` |
| Inventario y uso | `docs/biblioteca-componentes.md` |
