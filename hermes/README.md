# web-studio — plugin de Hermes Agent para crear sitios web profesionales y 3D

Plugin nativo de [Hermes Agent](https://github.com/NousResearch/hermes-agent) que le da a tu agente
un flujo completo para construir sitios de nivel agencia: dirección de arte, textos, proyecto
Vite listo para producción, hero 3D o cinematográfico controlado por scroll, y auditoría previa
al lanzamiento.

## Qué incluye

| Tipo | Nombre | Para qué sirve |
|---|---|---|
| Skill | `web-studio:pro-website-builder` | Del brief al sitio terminado: diseño, copy, secciones, QA |
| Skill | `web-studio:cinematic-scroll-hero` | Convertir un video (IA o render) en un hero "3D" que avanza con el scroll |
| Skill | `web-studio:threejs-3d-website` | Hero 3D en tiempo real con Three.js, cámara por scroll y modelos GLB |
| Skill | `web-studio:website-launch-qa` | Auditoría antes de publicar: SEO, accesibilidad, peso, enlaces, movimiento |
| Tool | `web_studio_scaffold` | Crea el proyecto (hero `three`, `scrub` o `static`, colores, idioma) |
| Tool | `web_studio_extract_frames` | Video → secuencia WebP + `manifest.json` (escritorio y móvil) |
| Tool | `web_studio_audit` | Audita la carpeta compilada (`dist/`) sin usar la red |
| Comando | `/webstudio` | Muestra la ayuda del plugin dentro de Hermes |

La plantilla del sitio (Vite + GSAP + Lenis + Three.js, fuentes autoalojadas) vive en
`web-studio/skills/pro-website-builder/templates/site/`.

## Requisitos en la máquina donde corre Hermes

- Hermes Agent (probado con la versión `2026.9.24`, Python 3.14).
- Node.js 20 o superior y npm (para instalar y compilar los sitios).
- ffmpeg y ffprobe (solo para el hero de secuencia de fotogramas).

En un VPS Ubuntu/Debian (por ejemplo Hostinger), mira primero qué tienes:

```bash
node --version
```

```bash
ffmpeg -version
```

Si falta ffmpeg:

```bash
sudo apt-get update && sudo apt-get install -y ffmpeg
```

Si falta Node.js o es anterior a la versión 20, instala la versión 22 LTS siguiendo la guía oficial
de `https://nodejs.org/en/download`. Los binarios oficiales y sus sumas SHA-256 están en
`https://nodejs.org/dist/latest-v22.x/`. Si usas un script de instalación, **descárgalo y léelo
antes de ejecutarlo**: no lo pases directamente a `bash` con una tubería.

## Instalación

### Opción A — desde GitHub (recomendada para un VPS)

Con este proyecto subido a un repositorio de GitHub, en el servidor:

```bash
hermes plugins install TU_USUARIO/TU_REPO/hermes/web-studio --enable
```

Hermes descarga solo esa carpeta, la revisa y la habilita. Reinicia Hermes (o su gateway).

Esta vía no se ha probado desde el entorno donde se creó el plugin. Con un repositorio privado,
Hermes prueba primero sin credenciales y después con la credencial de GitHub que tenga guardada
el servidor; si no hay ninguna, la descarga falla. En ese caso, usa la opción B.

### Opción B — copiando la carpeta

Sube la carpeta `hermes/` al servidor (por SFTP, `scp` o el administrador de archivos) y ejecuta:

```bash
bash install.sh
```

El script copia `web-studio/` a `~/.hermes/plugins/web-studio`, guarda una copia de respaldo si ya
existía y ejecuta `hermes plugins enable web-studio`. Si Hermes usa otra carpeta:
`HERMES_HOME=/ruta bash install.sh`.

### Comprobar que cargó

```bash
hermes plugins list
```

Debe aparecer `web-studio` como `enabled`. Dentro de Hermes escribe `/webstudio`.

## Generación de imágenes y video (opcional)

Para el flujo "imagen → video → hero con scroll" el agente puede usar:

- El servidor MCP oficial de Higgsfield (inicio de sesión en el navegador, sin clave de API):

  ```bash
  hermes mcp add higgsfield --url https://mcp.higgsfield.ai/mcp --auth oauth
  ```

- O las herramientas nativas de Hermes `image_generate` / `video_generate` con el proveedor que
  tengas configurado.

Las generaciones consumen tus créditos: las skills le indican al agente que diga cuántas piensa
hacer y espere tu confirmación.

## Cómo pedirlo

- "Usa pro-website-builder para crear el sitio de mi panadería, en español, con hero 3D."
- "Tengo este video del producto: conviértelo en un hero con scroll para el sitio."
- "Audita el sitio antes de publicarlo y arregla lo que encuentres."

## Cómo se adapta el hero

La plantilla decide sola, midiendo la página:

| Situación | Qué ve el visitante |
|---|---|
| Móvil vertical, tableta, escritorio | Hero fijado: el scroll mueve la cámara y cambia los textos |
| Poco sitio sobre el texto (por ejemplo 360 × 640) | Lo mismo, con el objeto asomando por detrás del texto |
| Pantalla de menos de 36 rem de alto, o texto que no cabe en ella | Contenido normal: los tres textos uno tras otro; el objeto queda en una franja arriba o, en pantallas anchas, al lado |
| Pantalla estrecha y muy baja (móvil en horizontal, por ejemplo 844 × 390) | Contenido normal, sin objeto 3D |
| Movimiento reducido activado en el sistema | Contenido normal con una vista fija del objeto |
| Sin JavaScript, sin WebGL o si un script no carga | Contenido normal sobre el fondo degradado |

Detrás del texto hay un panel del color de la página y, bajo el menú, una banda; tras el primer
scroll el menú lleva además su propio fondo, casi opaco. Están para que la lectura no dependa de
lo que dibuje la escena. Lo que se midió (con la paleta y los textos de ejemplo) y lo que no:
`../docs/informes/evidencia/legibilidad-heroe.md`. Con otra paleta, otros textos o fotogramas
propios hay que volver a mirarlo: la skill `web-studio:website-launch-qa` lo pide.

## Pruebas

Desde esta carpeta (`hermes/`):

```bash
python3 -m pytest tests -q
```

```bash
hermes plugins validate ./web-studio
```

```bash
hermes plugins doctor ./web-studio
```

Resultados de la última ejecución: ver `../docs/informes/informe-final.md`.

### Comprobaciones del hero en el navegador (opcionales)

Dos herramientas de desarrollo para la plantilla. No forman parte del plugin: no se instalan en
el servidor. Necesitan Node.js, un sitio ya compilado y el navegador de pruebas de
`../apps/demo` (`npm ci` en esa carpeta).

```bash
python3 web-studio/skills/pro-website-builder/scripts/scaffold.py --dir /tmp/sitio --name Acme --hero three
```

```bash
(cd /tmp/sitio && npm install && npm run build)
```

`tests/hero-behaviour.mjs` comprueba el comportamiento: un móvil que gira y vuelve, una ventana
que se encoge, movimiento reducido, sin JavaScript, sin WebGL y scripts que no llegan a cargar.
En todos los casos los tres textos del hero tienen que poder leerse.

```bash
SITE=/tmp/sitio node tests/hero-behaviour.mjs
```

`tests/hero-contrast.mjs` mide, sobre los píxeles, el contraste de cada línea de texto del hero
y del menú con lo que tiene detrás.

```bash
SITE=/tmp/sitio node tests/hero-contrast.mjs --sizes 1440x900,390x664 --stops 0,0.5,1 --out /tmp/contraste
```

Con `REDUCED=1` mide el modo de movimiento reducido. Con `EXTRA_CSS` se le puede inyectar CSS; el
peor caso usado en las medidas pinta el lienzo de blanco puro (el valor exacto está en el
comentario inicial del archivo).

## Licencia

MIT. La plantilla usa GSAP, Lenis, Three.js y fuentes de Fontsource. Lenis y Three.js son MIT y
las fuentes, SIL OFL 1.1. GSAP tiene licencia propia («Standard No Charge GSAP License»): permite
usarlo sin coste en sitios web, también comerciales, y prohíbe usarlo en constructores visuales
de animación que compitan con Webflow. Resumen en `../docs/componentes-terceros.md`.
