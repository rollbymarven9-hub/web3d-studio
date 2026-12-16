# Web3D Studio

Entorno de trabajo para crear sitios web 3D profesionales con Claude Code: agentes, skills,
servidores MCP, un control de calidad y un sitio de referencia que funciona. Incluye además el
plugin equivalente para Hermes Agent.

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| `apps/demo/` | Sitio de referencia: Next.js, React Three Fiber y GSAP, con una escena 3D dirigida por el scroll |
| `.claude/` | Diez agentes, veinte skills, cuatro reglas, permisos y material de terceros fijado por commit |
| `.mcp.json`, `scripts/mcp/` | Tres servidores MCP: Playwright, Chrome DevTools y la documentación de React Three Fiber |
| `scripts/` | Control de calidad, comprobación del entorno, generador de sitios |
| `docs/` | Arquitectura, decisiones, convenciones, patrones, pruebas, errores conocidos e informes |
| `hermes/` | Plugin `web-studio` para Hermes Agent, con su propio `README.md` |

El estado verificado, con cifras y límites, está en `docs/informes/informe-final.md`.

## Requisitos

- Node.js 22 o posterior, con npm.
- Python 3, para la auditoría de lanzamiento y las pruebas del plugin de Hermes.
- El Chromium de Playwright 1.63.0, para las pruebas de navegador.
- Opcional: ffmpeg (hero por fotogramas) y Claude Code (probado con la versión 2.1.348).

## Ver la demo

```bash
cd apps/demo && npm ci
```

```bash
npm run dev
```

Se abre en `http://localhost:3000`. Para ver la versión de producción, que es la que se prueba:

```bash
npm run build && npm run preview
```

Queda en `http://127.0.0.1:4173`.

## Comprobarlo todo

Desde la raíz del repositorio:

```bash
npm ci
```

```bash
npm run env:check
```

```bash
npm run gate
```

- `env:check` valida agentes, skills, reglas, permisos, servidores MCP y que toda ruta citada en la
  documentación exista.
- `gate` pasa tipos, lint, pruebas unitarias, build, pruebas de navegador, auditoría de
  dependencias y auditoría de lanzamiento. `npm run gate:full` añade Lighthouse; en una máquina
  sin GPU, `npm run gate:ci`.
- En una máquina nueva, antes de las pruebas de navegador:
  `cd apps/demo && npx playwright install chromium`.

## Usarlo con Claude Code

1. Abre Claude Code **en la raíz del repositorio**.
2. La primera vez, acepta el diálogo de confianza de la carpeta. Hasta entonces Claude Code ignora
   los permisos del proyecto y deja los servidores MCP pendientes de aprobación.
3. Pide lo que necesitas. Por ejemplo: «Crea un sitio 3D para una marca de relojes» pone en marcha
   el protocolo de ocho fases (`/protocolo-proyecto`).

`CLAUDE.md` explica las reglas, los comandos, los agentes y las skills. Para que el arquitecto
dirija la sesión y reparta el trabajo entre los otros nueve agentes:

```bash
claude --agent arquitecto-principal
```

## Crear un sitio nuevo

```bash
npm run new:site -- mi-sitio
```

Crea una carpeta con ese nombre dentro de `apps/`, a partir de la demo, con su brief por rellenar
(`apps/<sitio>/docs/brief.md`). Los pasos siguientes están en la skill `nuevo-sitio-3d`.

## Usarlo con Hermes Agent

El plugin es independiente del resto: basta la carpeta `hermes/`. Instalación, requisitos y
ejemplos en `hermes/README.md`.

## Lo que conviene saber antes de fiarse

- El rendimiento se ha medido en un contenedor sin GPU. Los FPS, el tiempo de bloqueo y la
  puntuación de Lighthouse **no representan** a un dispositivo real.
- Solo se ha probado en Chromium.
- No se ha desplegado nada y la plantilla de integración continua no se ha ejecutado nunca.
- El material de `.claude/references/` es de terceros y conserva sus licencias. El repositorio no
  incluye todavía un archivo `LICENSE` para el código propio: elegirlo es decisión de su dueño.
