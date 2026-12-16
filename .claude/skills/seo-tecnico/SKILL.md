---
name: seo-tecnico
description: SEO técnico para sitios Next.js con 3D - contenido indexable en HTML, metadatos, Open Graph, sitemap, robots, URL canónica, datos estructurados y relación con Core Web Vitals. Usar al crear páginas o rutas, preparar un lanzamiento o auditar la visibilidad en buscadores.
---

# SEO técnico

## Principio

Un buscador indexa HTML. Todo el contenido que importa sale del servidor como texto dentro de
encabezados y párrafos; nada vive solo dentro del canvas ni aparece solo tras ejecutar
JavaScript. La arquitectura del estudio (skill `arquitectura-web3d`) ya lo garantiza.

## Lo que hay en la demo

| Elemento | Dónde | Nota |
|---|---|---|
| Título y descripción | `metadata` en `src/app/layout.tsx` | Plantilla de título por página |
| URL base | `metadataBase` desde `src/lib/site.ts` | Lee `NEXT_PUBLIC_SITE_URL` |
| Open Graph y Twitter | `metadata.openGraph` + `src/app/opengraph-image.png` (1200×630) y `opengraph-image.alt.txt` | La imagen se genera de la escena real con `npm run og` |
| Icono | `src/app/icon.svg` | |
| `robots.txt` | `src/app/robots.ts` | Con `export const dynamic = 'force-static'` |
| `sitemap.xml` | `src/app/sitemap.ts` | Ídem |
| Idioma | `<html lang="es">` | |
| 404 | `src/app/not-found.tsx` | |

Comprobado: Lighthouse da 100 en SEO en móvil y escritorio, y la auditoría de lanzamiento
(`audit_site.py`) no encuentra títulos, descripciones, imágenes OG ni enlaces internos rotos.

## Antes de publicar

1. **`NEXT_PUBLIC_SITE_URL` con el dominio real** en el entorno de compilación. Sin ella, las
   URL absolutas (canónica, OG, sitemap) apuntan a `http://localhost:4173`.
2. Un `h1` por página; títulos de 50–60 caracteres y descripciones de 120–160, distintos por página.
3. URL canónica en cada página (`alternates.canonical`).
4. Texto alternativo en las imágenes que informan; `alt=""` en las decorativas.
5. Enlaces con texto que describe el destino.
6. Sitios en varios idiomas: una ruta por idioma y `alternates.languages`.
7. `robots` sin bloquear lo que debe indexarse; entornos de prueba con `noindex`.

## Datos estructurados

JSON-LD (`Organization`, `Product`, `BreadcrumbList`, `FAQPage`…) en un
`<script type="application/ld+json">` generado en el servidor con datos reales: nunca reseñas ni
valoraciones inventadas. Un bloque `application/ld+json` no es código ejecutable, así que la CSP
no lo bloquea. Aun así, después de añadirlo, repetir `npm run build` y las pruebas de navegador,
que fallan ante cualquier aviso de CSP en consola.

La demo no incluye datos estructurados porque la marca es ficticia.

## Rendimiento y SEO

Los Core Web Vitals son señal de posicionamiento. Ver skill `rendimiento-web`. El LCP debe ser
texto o una imagen del servidor, nunca algo que dependa de que cargue three.js.

## Comprobación

```bash
npm run build
python3 ../../hermes/web-studio/skills/website-launch-qa/scripts/audit_site.py out
npm run lighthouse        # categoría SEO
```

Tras publicar (con autorización): validar los datos estructurados con la prueba de resultados
enriquecidos del buscador y enviar el sitemap. **No verificado aquí**: nada se ha publicado.

## Referencias incluidas

En `.claude/references/web-quality-skills/skills/seo/` (inglés, fijadas por
commit): `SKILL.md` y `references/STRUCTURED-DATA.md` (ejemplos de esquemas).
