#!/usr/bin/env bash
# Quality gate: every check a project must pass before it is called done.
#
#   scripts/quality-gate.sh [app-dir]        default app-dir: apps/demo
#   LIGHTHOUSE=1 scripts/quality-gate.sh     also run Lighthouse (slow)
#   SOFTWARE_GL=1 ...                        machines without a GPU (CI, containers)
#
# Each step runs even if an earlier one failed, so one run shows everything that is wrong.
# Exit code: 0 if every step passed, 1 otherwise. A summary is written to
# <app-dir>/test-results/quality-gate.md.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$(cd "${1:-$ROOT/apps/demo}" && pwd)"
RESULTS="$APP/test-results"
SUMMARY="$RESULTS/quality-gate.md"
AUDIT="$ROOT/hermes/web-studio/skills/website-launch-qa/scripts/audit_site.py"
mkdir -p "$RESULTS"

failures=0
rows=()

step() {
  local name="$1"
  shift
  local log
  log="$RESULTS/gate-$(echo "$name" | tr ' /' '--' | tr '[:upper:]' '[:lower:]').log"
  local started=$SECONDS
  printf '\n\033[1m▶ %s\033[0m\n' "$name"
  if (cd "$APP" && "$@") >"$log" 2>&1; then
    rows+=("| $name | ✅ pasa | $((SECONDS - started)) s | \`$(tail -n 1 "$log" | cut -c1-110)\` |")
    tail -n 4 "$log"
  else
    failures=$((failures + 1))
    rows+=("| $name | ❌ falla | $((SECONDS - started)) s | ver \`${log#"$APP"/}\` |")
    tail -n 25 "$log"
  fi
}

step "Tipos (tsc)" npm run --silent typecheck
step "Lint (eslint)" npm run --silent lint
step "Pruebas unitarias" npm run --silent test:unit
step "Compilación de producción" npm run --silent build
step "Pruebas de navegador" npm run --silent test:e2e
step "Dependencias (npm audit)" npm audit --omit=dev
if [ -f "$AUDIT" ] && command -v python3 >/dev/null 2>&1; then
  step "Auditoría de lanzamiento" python3 "$AUDIT" out
fi
if [ "${LIGHTHOUSE:-0}" = "1" ]; then
  step "Lighthouse" npm run --silent lighthouse
fi

{
  echo "# Puerta de calidad"
  echo
  echo "- Proyecto: \`${APP#"$ROOT"/}\`"
  echo "- Fecha: $(date -u '+%Y-%m-%d %H:%M UTC')"
  echo "- Node $(node --version), npm $(npm --version)"
  echo
  echo "| Paso | Resultado | Duración | Última línea |"
  echo "|---|---|---|---|"
  printf '%s\n' "${rows[@]}"
  echo
  if [ "$failures" -eq 0 ]; then echo "**Resultado: todos los pasos pasan.**"; else echo "**Resultado: $failures paso(s) fallan.**"; fi
} >"$SUMMARY"

printf '\nResumen en %s\n' "$SUMMARY"
[ "$failures" -eq 0 ]
