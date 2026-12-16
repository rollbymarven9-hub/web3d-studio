---
paths:
  - "apps/*/src/components/story/**"
  - "apps/*/src/lib/**"
---

# Al tocar la escena 3D

Procedimiento completo: skill `escena-3d`. Lo que no se rompe:

- Nada de `setState` ni de objetos de three.js nuevos (`new Vector3`, `new Color`…) por
  fotograma. El progreso se lee del almacén compartido (`src/lib/progress-store.ts`) dentro de
  `useFrame`.
- Lo que decide qué se ve (poses, cámara, geometría) es una función pura en `src/lib` con su
  prueba de Vitest. El componente solo la aplica.
- Lo que se crea a mano (geometrías, materiales, texturas, render targets) se libera con `dispose()`.
- El canvas se carga en diferido y conserva póster y modo estático.
- El objeto se encuadra en el sitio que deja el texto, medido en la página (`stageFrame`,
  ADR-0012). Un encuadre nuevo no supone dónde está el texto: lo lee de `storyProgress.room`.
- `three` sigue en su versión exacta. Ningún recurso de otro origen (HDRI, decodificadores, modelos).
- Consola limpia: un aviso de three.js es un fallo.
- Comprobar en navegador real: `npm run build && npm run test:e2e`, y mirar `npm run capture`.
  Si cambió el encuadre, el velo, los colores o el texto del héroe, además `npm run legibility`.
