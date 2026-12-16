# Auditoría del entorno

Fecha: 2026-12-16. Todo lo que aparece aquí se observó ejecutando comandos de solo lectura en esa
fecha. Lo que no se pudo inspeccionar se dice expresamente.

## 1. Los tres sitios

| Sitio | Qué es | Acceso desde esta sesión |
|---|---|---|
| Contenedor en la nube | Donde corre esta sesión de Claude Code y donde se ha construido todo | Completo, pero efímero |
| Mac del usuario | Su ordenador, conectado por Remote Control | Lectura; no se ha instalado ni escrito nada |
| VPS de Hostinger | Donde el usuario tiene Hermes Agent | Ninguno |

## 2. Contenedor en la nube

| Recurso | Valor |
|---|---|
| Sistema | Ubuntu 24.04.5 LTS, x86_64 |
| CPU y memoria | 4 núcleos, 15,7 GB |
| GPU | Ninguna: WebGL se dibuja por software |
| Node.js / npm | 22.23.5 / 10.9.9 |
| pnpm / yarn / bun | 10.28.0 / 1.22.22 / 1.4.4 |
| Git / GitHub CLI | 2.43.0 / 2.89.0 |
| Python / uv | 3.13.18 / 0.11.32 |
| ffmpeg | 6.1.1 |
| Docker | 29.9.3 |
| Claude Code | 2.1.348 (instalación nativa) |
| Navegador de pruebas | Chromium de Playwright 1.63.0, en `/opt/pw-browsers/chromium-1243` |
| No instalados | Blender, Hermes Agent, CLI de Vercel, Netlify y Wrangler |

- **Es efímero.** El contenedor se recicla al terminar la sesión. Lo que no se entregue o no se
  suba a un repositorio se pierde.
- **Red restringida.** Solo salen las conexiones a los hosts permitidos. Con aprobación del
  usuario se añadieron cuatro al entorno por defecto: `www.youtube.com`, `mcp.context7.com`,
  `docs.pmnd.rs` y, al final, `gsap.com` (para leer la licencia de GSAP).
- **`claude doctor`**: búsqueda y conexión con la API correctas. Tres avisos sobre cómo está
  instalado Claude Code en la imagen (método de instalación desconocido, un enlace que falta y una
  instalación antigua por npm). Son de la imagen del contenedor; no se han tocado.

### Skills, plugins y conectores que ya existían

| Dónde | Qué había | ¿Sirve para web 3D? |
|---|---|---|
| Skills de usuario en el contenedor | `session-start-hook` y la carpeta `synced` | No |
| Skills integradas en Claude Code | `code-review`, `security-review`, `simplify`, `update-config`, `claude-api`, entre otras | Sí, como apoyo: revisión de código y de seguridad |
| Conectores de la sesión | Figma (oficial), Claude Artifacts, Claude Docs y el gestor de sesiones en la nube | Figma sí; **no se ha hecho ninguna llamada** para no gastar la cuota de la cuenta |
| Servidores MCP de proyecto | Ninguno | — |
| Agentes personalizados | Ninguno | — |

Nada de lo existente cubría Three.js, React Three Fiber, GSAP, rendimiento 3D ni un control de
calidad. Por eso se crearon los agentes, las skills y la configuración de este repositorio.

## 3. Mac del usuario

| Recurso | Valor |
|---|---|
| Sistema | macOS 26.0 (25A354), Apple Silicon (arm64) |
| CPU y memoria | 14 núcleos, 36 GB |
| Disco | Unos 710 GB libres |
| Aplicaciones relevantes | Claude, Google Chrome y Safari |
| En el PATH | Ninguna de estas: `node`, `npm`, `pnpm`, `yarn`, `bun`, `gh`, `brew`, `docker`, `blender`, `claude`, `ffmpeg`, `hermes` |
| `git` y `python3` | Solo los accesos de Apple en `/usr/bin`. Las herramientas de línea de comandos de Xcode **no están instaladas** (`xcode-select -p` da error), así que no funcionan |
| Claude Code de usuario | `~/.claude` existe, sin carpeta `skills` ni `agents` |

- **Hermes Agent no está en este Mac** con la cuenta conectada. El usuario indicó después que lo
  tiene en un VPS de Hostinger.
- **Un efecto no deseado:** al ejecutar `git --version` durante la primera lectura, macOS abrió su
  diálogo para instalar las herramientas de Xcode. No se aceptó nada desde aquí. Se puede cancelar,
  o aceptar si se quiere tener Git en el Mac.
- **No inspeccionado:** la carpeta de plugins de Claude del usuario y la otra cuenta de macOS del
  equipo. El modo automático de permisos bloqueó ambas lecturas y no se insistió.
- Las carpetas que el Mac comparte por Remote Control pertenecen a otros proyectos. No se ha
  escrito nada en ellas.

### Qué haría falta para usar este entorno en el Mac

Node.js 22 o posterior, Git (las herramientas de Xcode) y la CLI de Claude Code, además de una
copia del repositorio. Son instalaciones en el sistema del usuario: no se han hecho. Sin ellas, la
alternativa es seguir en sesiones en la nube con el repositorio en GitHub.

## 4. Hermes Agent

- **Instancia del usuario (Hostinger): sin acceso.** No se ha instalado ni probado nada allí.
- **Probado aquí:** Hermes Agent `vgit.48afea7 (2026.9.24)`, instalado desde
  `NousResearch/hermes-agent` (commit `48afea7bdd89`) en un entorno virtual temporal, con una
  carpeta `HERMES_HOME` también temporal. Con esa instalación pasaron `hermes/install.sh`,
  `hermes plugins validate` y `hermes plugins doctor`. Las 21 pruebas de `hermes/tests` pasan.
- El entorno virtual vive en la carpeta temporal de la sesión y desaparece con ella. Para repetir
  la prueba hay que reinstalar Hermes.

## 5. Cambios fuera de este repositorio

Para que nada quede sin decir:

| Cambio | Dónde | Quién lo autorizó |
|---|---|---|
| Cuatro hosts añadidos a la lista de red (el último, `gsap.com`, para leer la licencia de GSAP) | Entorno en la nube por defecto del usuario | El usuario, en cada aviso |
| Sesión limitada a los dispositivos de confianza del usuario | Esta sesión | Consecuencia de conectar el Mac, aceptada por el usuario |
| Diálogo de instalación de Xcode abierto | Mac | Nadie: efecto no previsto de un comando de lectura |
| Una llamada de prueba a Claude Code (unos 0,07 USD estimados de uso del plan, sin excedente) | Cuenta del usuario | Nadie: se esperaba que no llegara al modelo |

Al final de la sesión, a petición del usuario, el proyecto se subió a la rama principal de un
repositorio privado de GitHub que creó él mismo. No se ha instalado nada en `~/.claude` de ningún
equipo, no se ha abierto ningún pull request y no se ha desplegado nada.

## 6. Qué falta en cada sitio

| Sitio | Para usar el entorno de Claude Code | Para usar el plugin de Hermes |
|---|---|---|
| Sesiones en la nube | El repositorio en GitHub, adjunto a la sesión | — |
| Mac | Node.js 22+, Git, Claude Code y una copia del repositorio | — |
| VPS de Hostinger | — | Copiar `hermes/` y ejecutar `install.sh`, o `hermes plugins install` desde un repositorio |
