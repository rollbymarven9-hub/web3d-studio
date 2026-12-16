---
name: frontend-next
description: Convenciones verificadas para Next.js 16 (App Router, export estático), React 19, TypeScript estricto y Tailwind CSS 4 en los sitios del estudio - componentes de servidor y cliente, hidratación segura, fuentes locales, tokens de diseño y variantes. Usar al crear o modificar páginas, layouts, componentes, estilos o configuración de un sitio.
---

# Frontend: Next.js 16 + React 19 + TypeScript + Tailwind 4

Versiones comprobadas en `apps/demo`: next 16.5.2, react 19.3.1, tailwindcss 4.3.3, TypeScript 5.

## Antes de escribir código

Next.js cambia entre versiones mayores. La documentación que corresponde a la versión instalada
está en `node_modules/next/dist/docs/`; leer allí la página del API que se vaya a usar en lugar
de fiarse de la memoria. El `AGENTS.md` que genera Next en cada app lo exige.

## Export estático

`next.config.ts` usa `output: 'export'`, `trailingSlash: true` e `images: { unoptimized: true }`.
Consecuencias comprobadas:

- No existe `headers()` ni nada que dependa de la petición. Las cabeceras de seguridad se generan
  después de compilar (`scripts/security-headers.mjs`, ver skill `seguridad-web`).
- `robots.ts` y `sitemap.ts` necesitan `export const dynamic = 'force-static'`.
- `opengraph-image.png` + `opengraph-image.alt.txt` e `icon.svg` funcionan por convención de archivo.
- `cacheComponents` y `partialPrefetching` son incompatibles con el export: no activarlos.
- Si un proyecto necesita lógica por petición, se quita `output: 'export'` y se registra en un ADR.

## Servidor y cliente

- Todo es componente de servidor salvo que necesite estado, efectos o APIs del navegador.
- `'use client'` va en la hoja interactiva, no en la sección entera. Las secciones de contenido
  siguen siendo de servidor y se enganchan al movimiento con atributos `data-*`.
- `next/dynamic(() => import('./X'), { ssr: false })` solo puede llamarse desde un componente
  cliente. Es la forma de sacar three.js del bundle inicial.
- Las props de layout y página usan los tipos globales que genera Next (`LayoutProps<'/'>`).

## Hidratación segura

El linter (`eslint-plugin-react-hooks`, regla `react-hooks/set-state-in-effect`) rechaza
`setState` síncrono dentro de un efecto. Para leer algo del navegador en el primer render:

```ts
// src/lib/use-capabilities.ts
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,                                   // se actualiza si cambia el ajuste
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,                                              // valor en servidor e hidratación
  );
}
```

El valor de servidor debe ser el que no produce saltos: optimista para «puede 3D», `false` para
«movimiento reducido». Derivar con `useMemo` o en el propio render antes que guardar en estado.

## Fuentes

`next/font/local` con archivos `.woff2` dentro de `src/app/fonts/` y `variable: '--font-…'`.
Sin peticiones a servidores de terceros: es más rápido, respeta la privacidad y permite una CSP
con `font-src 'self'`. Cada fuente lleva su licencia anotada en `src/app/fonts/README.md`.

## Tailwind CSS 4

- Los tokens se declaran en CSS, no en un archivo de configuración, en `src/app/theme.css`:
  `@theme inline` para las fuentes (`--font-*`, que apuntan a las variables de `next/font`) y
  `@theme static` para colores, curva y tamaños (`--color-*`, `--ease-*`, `--text-*`).
- Variante propia para el modo estático, con cuatro `@slot` (compila; comprobado):

```css
@custom-variant still {
  @media (prefers-reduced-motion: reduce) { @slot; }
  @media (max-height: 25.99rem), … { @slot; }          /* pantalla pequeña: SMALL_STAGE en story.ts */
  &:where(html:not([data-js]) *) { @slot; }            /* la app no ha arrancado: src/lib/boot.ts */
  &:where([data-mode='still'], [data-mode='still'] *) { @slot; }
}
```

  La lista de pantallas pequeñas está también en `SMALL_STAGE` (`src/lib/story.ts`), que es lo
  que lee el componente con `useSmallStage()`; `tests/unit/small-stage.test.ts` exige que las dos
  sean idénticas.
- Una variante con `&:where(…)` aplicada a un pseudo-elemento genera un selector inválido
  (`::before:where()`). Se aplica al elemento y se anida el pseudo-elemento:

```css
.story-chapter { @variant still { &::before { display: none; } } }
```

- CSS propio para lo que no es utilidad (escena, cabecera, tarjetas) en archivos por área
  (`story.css`, `globals.css`), usando los mismos tokens.
- Con Turbopack, los `.css` pasan por el loader `@tailwindcss/turbopack` (ver `next.config.ts`).

## TypeScript y dependencias

- `strict` activado; sin `any`; los tipos de dominio viven en `src/lib`.
- Versión exacta (sin `^`) para paquetes cuya actualización menor ya ha roto algo:
  `three`, `@types/three`, `@playwright/test`, `playwright-core`.
- `npm ci` para instalar; el lockfile se versiona.

## Responsive

- La composición de la escena cambia por **relación de aspecto**, no por ancho: las mismas dos
  fronteras (`23/20` y `4/5`) están en CSS (`@media (min-aspect-ratio: …)`) y en `WIDE_ASPECT` y
  `TALL_ASPECT` de `src/lib/story.ts`. Dentro de cada composición, el objeto se encuadra en el
  hueco que deja el texto, medido en el DOM (`stageFrame`, ADR-0012).
- **Un escenario fijo no se puede recorrer con scroll.** Lo que no cabe en un bloque
  `position: sticky` de `100svh` no se lee nunca. Si el capítulo más alto no cabe (móvil tumbado,
  móvil estrecho, zoom al 200 %), el héroe pasa a su versión estática, que es contenido normal
  (ADR-0013). Al cambiar el texto del héroe se vuelve a medir y se ajusta `SMALL_STAGE`;
  `viewports.spec.ts` falla si un capítulo deja de caber en los tamaños que siguen con scroll.
- La fila de una rejilla que debe medir lo que su contenedor se fija
  (`grid-template-rows: minmax(0, 1fr)`): una fila implícita crece con su hijo más alto y se lleva
  consigo todo lo que comparte celda (en la demo, el canvas).
- `overflow-x: clip` en `body` evita el scroll horizontal sin crear un contenedor de scroll.
  Las pruebas miden `scrollWidth - clientWidth` en escritorio y móvil.
- Probar a 320 px de ancho, con el móvil tumbado (844×390, 667×375) y con zoom al 200 %.

## Comandos

```bash
npm run dev         # desarrollo
npm run typecheck   # next typegen && tsc --noEmit
npm run lint        # eslint
npm run build       # export estático + out/_headers
npm run preview     # sirve out/ con compresión y cabeceras de producción
```
