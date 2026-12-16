# Orbe Atelier · Astrolabio N.º 7

Página de demostración de una experiencia web 3D guiada por scroll. La marca y el producto son
ficticios: sirve como referencia de arquitectura, calidad y pruebas para proyectos reales.

- **Next.js 16** (App Router, exportación estática) · **React 19** · **TypeScript** · **Tailwind CSS 4**
- **Three.js** con **React Three Fiber** y **drei** (solo `Sparkles` y `PerformanceMonitor`)
- **GSAP ScrollTrigger** y **Lenis** para scroll y animación del DOM
- **Vitest** (lógica), **Playwright** + **axe** (navegador), **Lighthouse** (laboratorio)

## Comandos

```bash
npm install          # dependencias
npm run dev          # desarrollo en http://localhost:3000
npm run build        # exportación estática en out/ + cabeceras de seguridad (out/_headers)
npm run preview      # sirve out/ en http://127.0.0.1:4173 con compresión y CSP
npm run typecheck    # TypeScript
npm run lint         # ESLint
npm run test:unit    # Vitest: coreografía, geometría y utilidades
npm run test:e2e     # Playwright: escritorio y móvil (necesita `npm run build` antes)
npm run lighthouse   # Lighthouse móvil, escritorio y control sin WebGL
npm run capture      # capturas de cada capítulo y sección en test-results/shots/
npm run legibility   # contraste del texto sobre la escena, medido en los píxeles (tras `npm run build`)
npm run og           # regenera src/app/opengraph-image.png desde la escena real
```

En máquinas sin GPU (CI, contenedores) usa `SOFTWARE_GL=1 npm run lighthouse`. Las pruebas de
Playwright ya incluyen los parámetros de WebGL por software.

## Cómo funciona

Toda la escena depende de un número: el progreso del scroll, de 0 a 1.

| Pieza | Archivo | Qué hace |
|---|---|---|
| Coreografía | `src/lib/story.ts` | Funciones puras: capítulos, pose de cada anillo, recorrido de cámara y encuadre del objeto en el sitio que deja el texto. Sin navegador ni GPU, con pruebas unitarias. |
| Geometría | `src/lib/ring-geometry.ts` | Anillo plano con cantos biselados y normales exactas por cara. |
| Estado compartido | `src/lib/progress-store.ts` | Objeto mutable que escribe el DOM y lee el bucle de render. No es estado de React: el scroll no provoca renders. |
| Historia | `src/components/story/StoryHero.tsx` | Pista de 420 svh con escenario fijo, capítulos, selector de acabado y carril de navegación. Mide dónde queda el texto y se lo pasa a la escena. |
| Escena | `src/components/story/Orrery.tsx` | Siete anillos, núcleo, cámara. Lee el progreso en cada fotograma. |
| Iluminación | `src/components/story/StudioEnvironment.tsx` | Mapa de entorno generado una vez a partir de paneles de luz. Sin archivos HDR ni red. |
| Animación de página | `src/components/motion/MotionRoot.tsx` | Scroll suave, apariciones, contadores y trazos, activados por atributos `data-*`. |

### Modos de la historia

| Modo | Cuándo | Qué se ve |
|---|---|---|
| Scroll | Navegador con WebGL y sin preferencia de movimiento reducido | Escenario 3D fijo, capítulos que cambian con el scroll |
| Estático | Movimiento reducido, sin WebGL, ahorro de datos, pantalla donde no cabe un capítulo (móvil apaisado, ventana muy baja, zoom alto), fallo en tiempo de ejecución, sin JavaScript o si la aplicación no llega a arrancar | Los cuatro capítulos como contenido normal junto a una ilustración SVG |

El texto se renderiza siempre en el servidor. El código 3D (three.js, React Three Fiber) va en
chunks aparte que se piden cuando el navegador está libre, y no se descargan en modo estático.

Un script en línea del `<head>` (`src/lib/boot.ts`) marca `<html data-js>` antes del primer
pintado. El héroe solo se monta como escenario mientras esa marca existe; si un script propio no
carga o la aplicación no arranca a tiempo, la marca se retira y los capítulos se leen apilados.

El objeto 3D nunca se dibuja debajo del texto: el encuadre se calcula con el hueco real que deja
el capítulo en pantalla (`docs/decisiones/0012-encuadre-desde-el-sitio-medido.md`). Qué pantallas
pasan a modo estático por tamaño está en `SMALL_STAGE` (`src/lib/story.ts`) y, con la misma
lista, en la variante `still` de `src/app/theme.css`
(`docs/decisiones/0013-escenario-pequeno-en-modo-estatico.md`). Las dos rutas parten de la raíz
del repositorio.

## Rendimiento

- JavaScript inicial en navegadores modernos: unos 200 kB con gzip (10 archivos). Código 3D diferido: unos 241 kB (2 archivos).
- Presupuesto de escena: 17 llamadas de dibujo y unos 18 000 triángulos.
- Resolución adaptativa: empieza en un máximo de 1,5× y sube o baja según el tiempo real de fotograma.
- El bucle de render se detiene cuando la historia sale de pantalla.
- Los shaders se compilan antes del primer fotograma, fuera del hilo principal cuando el navegador lo permite.

Las mediciones reales y sus límites están en `docs/informes/informe-final.md`, en la raíz del repositorio.

## Seguridad

`npm run build` genera `out/_headers` con una política CSP estricta: los scripts en línea que
escribe Next.js se permiten uno a uno por hash SHA-256, sin `unsafe-inline` ni `unsafe-eval`.
Netlify y Cloudflare Pages leen ese archivo directamente. Para otros servidores:

```bash
node scripts/security-headers.mjs --format=nginx
```

```bash
node scripts/security-headers.mjs --format=json
```

## Antes de publicar

1. Define `NEXT_PUBLIC_SITE_URL` con el dominio real (afecta a `canonical`, Open Graph, `robots.txt` y `sitemap.xml`).
2. Sustituye el contenido ficticio y la dirección `atelier@orbe.example`.
3. Ejecuta el control de calidad completo sobre esta carpeta: `bash ../../scripts/quality-gate.sh .`
4. Mide en un dispositivo con GPU real: `npm run build && npm run lighthouse`.

## Licencias

Fuentes Fraunces y Hanken Grotesk bajo SIL OFL 1.1 (ver `src/app/fonts/README.md`).
GSAP se distribuye con la licencia estándar "no charge" de GreenSock; revísala antes de un uso comercial.
