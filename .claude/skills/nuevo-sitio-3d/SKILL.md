---
name: nuevo-sitio-3d
description: Crear un sitio web 3D nuevo en el repositorio a partir de la implementación de referencia - copia la app de demostración, la renombra y guía qué sustituir (marca, contenido, guion del scroll, escena, tokens) y qué conservar (modos, pruebas, seguridad). Usar cuando se pida empezar un sitio, una landing o una experiencia 3D nueva.
argument-hint: "<nombre-del-sitio>"
---

# Nuevo sitio 3D

Parte de `apps/demo`, que ya trae resuelto lo difícil de repetir: carga diferida de la escena,
modos de degradación, movimiento accesible, CSP estricta, pruebas y puerta de calidad.

## 1. Crear la app

```bash
node scripts/new-site.mjs <nombre-del-sitio>      # minúsculas, números y guiones
cd apps/<nombre-del-sitio> && npm ci
npm run typecheck && npm run build && npm run test:unit
```

El script copia la demo sin artefactos (`node_modules`, `.next`, `out`, `test-results`), cambia
el nombre del paquete y crea `apps/<nombre-del-sitio>/docs/brief.md` desde la plantilla. No sobrescribe una carpeta que
ya exista. En este punto el sitio nuevo es la demo con otro nombre y debe compilar.

## 2. Seguir el protocolo

Skill `protocolo-proyecto`: completar el brief (fase A), investigar (B), decidir arquitectura
(C) y diseño (D) **antes** de tocar el código copiado.

## 3. Qué sustituir

| Qué | Dónde |
|---|---|
| Marca, URL, contacto | `src/lib/site.ts` |
| Tokens de color y tipografía | `src/app/theme.css`; fuentes en `src/app/fonts/` con su licencia. Los `rgb(… / alfa)` de `globals.css` y `story.css` y los colores de la escena y el póster repiten esos valores a mano |
| Capítulos, cámara y composición | `src/lib/story.ts` y sus pruebas en `tests/unit/story.test.ts` |
| Objeto 3D | `src/components/story/Orrery.tsx`, `src/lib/ring-geometry.ts`, `src/lib/finishes.ts` |
| Póster del modo estático | `src/components/story/Poster.tsx` |
| Secciones y textos | `src/components/sections/*` |
| Metadatos, icono, imagen Open Graph | `src/app/layout.tsx`, `icon.svg`, `npm run og` |
| Nombre del objeto de depuración | `window.__orbe`: buscar `__orbe` en toda la app (`src/`, `tests/e2e/` y `scripts/capture.mjs`) |
| Textos esperados en las pruebas | `tests/e2e/*.spec.ts` |

Cambiar por capas y con el sitio compilando en cada paso: tokens → contenido → póster →
escena → movimiento.

## 4. Qué conservar

- La estructura de tres capas y el almacén compartido (skill `arquitectura-web3d`).
- `StoryHero.tsx` como orquestador: decide el modo, carga el canvas en diferido, lo apaga fuera
  de pantalla y cae al modo estático si la escena falla.
- `MotionRoot.tsx` y el contrato de atributos `data-*`.
- El guardián de arranque: `src/lib/boot.ts`, `<BootMark />` y el `<script>` del `<head>` en
  `src/app/layout.tsx`. Sin él, `<html>` no lleva `data-js` y la página se queda en modo estático.
- `scripts/` (vista previa, cabeceras, capturas, Lighthouse).
- Las pruebas de modos alternativos, accesibilidad, cabeceras y consola limpia. Se adaptan los
  textos y selectores; no se eliminan.

## 5. Cerrar

- Quitar lo que quede de la demo: buscar «Orbe», «Astrolabio» y `orbe` en la app nueva.
- `bash scripts/quality-gate.sh apps/<nombre-del-sitio>` en verde (skill `control-calidad`).
- Informe de entrega en `apps/<nombre-del-sitio>/docs/informe.md`.

## Si el hero no es una escena en tiempo real

Para un hero por fotogramas, ver `hero-cinematografico`: se sustituye el canvas de R3F por un
componente que pinta fotogramas, y el resto de la estructura se mantiene.
