---
paths:
  - "apps/*/scripts/security-headers.mjs"
  - "apps/*/next.config.ts"
  - "apps/*/package.json"
  - "package.json"
  - ".mcp.json"
  - ".claude/settings.json"
  - "scripts/mcp/**"
  - "skills.lock.json"
---

# Al tocar configuración sensible

Procedimiento completo: skill `seguridad-web`. Lo que no se rompe:

- La CSP no lleva `'unsafe-inline'` ni `'unsafe-eval'` para scripts. Un origen nuevo se añade a
  la directiva concreta, con su motivo, y se vuelve a pasar el e2e.
- Una dependencia nueva pasa el criterio de la skill `arquitectura-web3d` y viaja con su lockfile.
- Un servidor MCP nuevo: fuente oficial, licencia, qué datos envía, versión fijada, prueba real
  (`npm run mcp:test`) y anotación en `docs/mcp.md`. Nunca se inventa uno.
- No se relajan permisos en `.claude/settings.json` sin que el usuario lo pida.
  `mcp__playwright__browser_run_code_unsafe` sigue denegado.
- El material de `.claude/references/` no se edita a mano: se actualiza con
  `npm run skills:sync -- --update` y se revisa el contenido que cambió.
- Ningún secreto en estos archivos.
