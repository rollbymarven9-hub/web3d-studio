---
name: git-github
description: Flujo de trabajo con Git y GitHub para los proyectos del estudio - ramas, commits, qué no versionar, pull requests, CLI gh, integración continua con la puerta de calidad y recuperación ante errores. Usar al preparar un commit, una rama, un pull request, un flujo de CI o al deshacer un cambio.
---

# Git y GitHub

## Reglas

- Trabajar en una rama por cambio (`feat/…`, `fix/…`, `docs/…`); `main` siempre pasa la puerta de calidad.
- Commits pequeños que compilan. Mensaje: `tipo(ámbito): qué cambia` en imperativo y, debajo,
  el porqué cuando no sea obvio. Tipos: `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `chore`.
- **Hacer commit o push solo cuando el usuario lo pida.** Un pull request, solo si lo pide
  expresamente.
- No reescribir historia publicada: nada de `push --force` a `main`; en ramas propias,
  `--force-with-lease`.
- No saltarse hooks ni comprobaciones (`--no-verify`).
- Antes de `git add`, mirar `git status` y `git diff`: se versiona lo que se quiso cambiar.

## Qué no se versiona

`node_modules/`, `.next/`, `out/`, `test-results/`, `.playwright-mcp/`, `.env*`, vídeos y
modelos originales (`source/`), cachés. Está en `.gitignore`; si aparece algo de esto en
`git status`, se corrige el `.gitignore`, no se hace commit.

Antes de cada commit, comprobar que no entra ningún secreto: buscar `KEY`, `TOKEN`, `SECRET`,
`PASSWORD` en el diff. Si un secreto llegó a un commit, se **rota** además de borrarlo.

## Pull requests

1. Rama actualizada con `main` y puerta de calidad en verde.
2. Título como un commit; cuerpo con: qué cambia y por qué, cómo se probó (salida real), capturas
   si cambia lo visual, riesgos.
3. Un PR por tema; los cambios de formato van aparte de los de lógica.
4. Revisión con los comandos integrados `/code-review` y `/security-review` antes de pedir la humana.

`gh` cubre lo habitual: `gh pr create`, `gh pr view`, `gh pr checks`, `gh run view --log-failed`.
En sesiones en la nube, las herramientas de GitHub solo ven los repositorios adjuntos a la sesión.

## Integración continua

Plantilla en `docs/plantillas/ci-quality.yml`: valida el entorno con `scripts/check-env.mjs`,
instala dependencias con `npm ci`, instala el navegador de Playwright y ejecuta
`scripts/quality-gate.sh` sin Lighthouse (`SOFTWARE_GL` no hace falta: solo lo lee ese paso).
Las acciones van fijadas por commit. Se activa copiándola a `.github/workflows/`.

**No verificada**: no se ha ejecutado en GitHub Actions porque el proyecto todavía no está en
un repositorio. La primera ejecución dirá si necesita ajustes; consume minutos de Actions de la
cuenta, así que activarla es decisión del usuario.

## Recuperación

| Situación | Salida |
|---|---|
| Cambios sin commit que sobran | `git restore <archivo>` (mirar antes qué se pierde) |
| Último commit equivocado, sin publicar | `git commit --amend` o `git reset --soft HEAD~1` |
| Commit publicado que hay que deshacer | `git revert <sha>`: conserva la historia |
| Rama rota tras un rebase | `git reflog` y volver al estado anterior |
| Despliegue malo | Volver al despliegue anterior en el alojamiento y revertir el commit |

Todo lo que borra trabajo (`reset --hard`, `clean -fd`, borrar ramas) se confirma con el usuario.

## Versiones

Etiqueta `vX.Y.Z` en el commit que se publica; el informe de entrega cita esa etiqueta.
