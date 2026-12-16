---
name: modelos-3d
description: Pipeline de modelos 3D para la web - exportar desde Blender a glTF/GLB, inspeccionar, comprimir geometría (meshopt, Draco) y texturas, validar, cargar en Three.js o React Three Fiber y comprobar licencias. Usar al integrar, optimizar o depurar un modelo GLTF/GLB, o cuando un modelo pesa demasiado.
---

# Modelos 3D (glTF / GLB)

## ¿Modelo o geometría procedural?

Procedural (código) cuando la forma es geométrica: pesa bytes, se anima por parámetros y se
prueba con Vitest (la demo no usa ningún archivo de modelo). Modelo cuando la forma es orgánica
o viene de un producto real. Un modelo siempre pasa por este pipeline antes de entrar en `public/`.

## 1. Origen

- **Blender** (en el equipo de quien modela; no está instalado en la nube): aplicar
  transformaciones, eliminar lo que no se ve, materiales Principled BSDF, texturas potencia de
  dos, nombres con sentido. Exportar glTF 2.0 binario (`.glb`), +Y arriba.
- **Modelo de terceros**: anotar autor, licencia y URL en `public/models/README.md` antes de
  usarlo. Sin licencia clara no se usa.
- **Generado con IA**: cuesta créditos; pedir autorización antes y revisar la topología.

El original se guarda fuera de `public/` (`source/`); a `public/models/` solo llega el optimizado.

## 2. Inspeccionar y optimizar

Comprobado en este entorno con `@gltf-transform/cli` 4.5.1 sobre un modelo de prueba de
20 865 vértices y 40 960 triángulos (1,16 MB):

```bash
npx @gltf-transform/cli@4.5.1 inspect modelo.glb
npx @gltf-transform/cli@4.5.1 optimize modelo.glb modelo.opt.glb --compress meshopt   # 1,16 MB → 149 KB
npx @gltf-transform/cli@4.5.1 optimize modelo.glb modelo.opt.glb --compress draco     # 1,16 MB → 83 KB
npx @gltf-transform/cli@4.5.1 validate modelo.opt.glb
```

- `optimize` también suelda, simplifica y poda: en la prueba dejó 19 112 vértices y 37 464
  triángulos. Mirar siempre el resultado; si la silueta cambia, usar los pasos sueltos
  (`weld`, `simplify`, `meshopt`) con tolerancias propias.
- **meshopt** por defecto: decodifica rápido y el decodificador es pequeño. **Draco** cuando el
  tamaño de descarga manda; su decodificador (wasm) pesa más y hay que servirlo desde el propio sitio.
- Texturas: WebP o AVIF con `--texture-compress`; KTX2 necesita el binario `toktx`, que aquí no
  está instalado. **No verificado en este entorno**: compresión de texturas y KTX2.

## 3. Cargar

Comprobado: three 0.182.0 carga el archivo meshopt con `GLTFLoader` + `MeshoptDecoder` y conserva
el material PBR (`MeshStandardMaterial`, metalness y roughness).

```ts
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
```

En React Three Fiber: `useGLTF(url)` de Drei dentro de `<Suspense>`, con `useGLTF.preload(url)`
solo si el modelo se ve nada más cargar. Reglas:

- Los decodificadores se sirven desde el propio origen. Drei apunta por defecto a un CDN para
  Draco: la CSP del estudio (`script-src 'self'`, `connect-src 'self'`) lo bloquea, y es
  correcto que lo haga. Copiar el decodificador a `public/` y pasar su ruta.
- El modelo se carga después del primer pintado, con el póster visible mientras tanto.
- Al desmontar: `useGLTF.clear(url)` o `dispose()` de geometrías, materiales y texturas.
- `npx gltfjsx modelo.opt.glb --types` genera un componente tipado cuando hay que animar piezas.

**No verificado en este entorno**: Draco y KTX2 en navegador, y un modelo GLB dentro de la demo
de Next.js. La plantilla de Hermes (`hermes/web-studio/skills/pro-website-builder/templates/site/src/hero/three-hero.js`)
sí carga un GLB opcional; se probó a mano con Playwright el 2026-12-16 y no hay prueba
automatizada que lo repita.

## 4. Presupuesto

| Concepto | Orientación |
|---|---|
| GLB del hero | ≤ 1 MB (≤ 500 KB en móvil) |
| Triángulos | ≤ 200 000 en móvil |
| Texturas | ≤ 2048 px; una resolución menor para móvil |
| Materiales | Los menos posibles: cada uno es al menos un draw call |

## 5. Comprobar

- `inspect` sin avisos; `validate` sin errores.
- En navegador: sin errores de consola, sin peticiones a otros orígenes, `renderer.info`
  dentro del presupuesto.
- Puerta de calidad del sitio (skill `control-calidad`).

## Referencias incluidas

En `.claude/references/` (inglés, fijadas por commit):

- `threejs-skills/skills/threejs-asset-pipeline/SKILL.md` — gltf-transform, Draco, meshopt, KTX2, gltfjsx.
- `threejs-skills/skills/threejs-loaders/SKILL.md` — loaders, progreso, caché, clonado y liberación.
