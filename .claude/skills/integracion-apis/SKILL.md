---
name: integracion-apis
description: Diseño e integración de APIs y backend para los sitios del estudio - cuándo hace falta servidor, Route Handlers y Server Actions de Next.js, validación, autenticación y autorización, bases de datos, almacenamiento, webhooks, límites de peticiones y consumo desde el cliente. Usar al añadir un formulario, un servicio externo, una base de datos, un CMS o cualquier lógica de servidor.
---

# APIs y backend

**Estado**: la demo es un export estático sin servidor. Lo que sigue es el procedimiento del
estudio para cuando un proyecto lo necesite; **no se ha ejercitado en este entorno**. La primera
vez que se aplique, verificar cada punto contra la documentación de la versión instalada
(`node_modules/next/dist/docs/`) y registrar lo aprendido en `docs/errores-conocidos.md`.

## Primero: ¿hace falta servidor?

| Necesidad | Solución más simple |
|---|---|
| Formulario de contacto | Una función (serverless) o el servicio de formularios del alojamiento |
| Contenido editable | Archivos en el repositorio; CMS si edita alguien que no programa |
| Catálogo pequeño | JSON en el repositorio, generado en build |
| Cuentas, pagos, datos por usuario | Servidor: quitar `output: 'export'` y registrar un ADR |

Cada servicio añadido es coste, superficie de ataque y mantenimiento. Elegir el escalón más bajo
que resuelva la necesidad real.

## Con servidor Next.js

- **Route Handlers** (`app/api/…/route.ts`) para lo que consumen terceros o el cliente por
  `fetch`; **Server Actions** para mutaciones lanzadas desde formularios propios.
- **Validar en el servidor** toda entrada con un esquema (tipos, longitudes, formatos). Lo que
  valida el cliente es comodidad, no seguridad.
- **Autorizar cada operación** contra el recurso concreto.
- **Errores**: código HTTP correcto y mensaje útil para el usuario; el detalle va al registro
  del servidor, nunca a la respuesta.
- **Límite de peticiones** en todo lo público que escribe o envía correo.
- **Tiempo máximo y reintentos** con espera creciente al llamar a servicios externos.
- **Webhooks**: verificar la firma, responder rápido, procesar de forma idempotente.
- **Caché** explícita: decidir por ruta qué se cachea y cuánto.

## Secretos y configuración

- Las claves viven en variables de entorno del servidor. Nada secreto en `NEXT_PUBLIC_*`.
- El agente no pide que se pegue una clave en el chat: se configura en el entorno de ejecución.
- Un `.env.example` sin valores documenta qué variables existen.

## Datos

- Elegir base de datos solo cuando el proyecto la requiera, y registrar el porqué en un ADR.
- Migraciones versionadas; consultas parametrizadas; mínimo privilegio para el usuario de la app.
- Los servidores MCP de bases de datos (Supabase, Neon) **no están instalados**. Sus propios
  autores los recomiendan solo para desarrollo: si se añaden, limitados a un proyecto, en solo
  lectura y nunca contra producción. Detalle en `docs/mcp.md`.

## Autenticación

Usar un proveedor o una biblioteca mantenida. No implementar criptografía, almacenamiento de
contraseñas ni flujos OAuth a mano. Sesión en cookie `HttpOnly`, `Secure`, `SameSite=Lax` o
`Strict`. Ver skill `seguridad-web`.

## En el cliente

- `fetch` con `AbortController` y tiempo máximo; cancelar al desmontar.
- Tres estados visibles y accesibles: cargando, error (qué pasó y qué hacer) y vacío. Los
  cambios se anuncian en una región `aria-live`.
- Tipos compartidos entre servidor y cliente; nunca confiar en la forma de una respuesta externa
  sin validarla.
- Cada origen nuevo se añade a `connect-src` en `scripts/security-headers.mjs`, con su motivo.

## Pruebas

- Unitarias de la validación y de la lógica de negocio.
- De integración del handler con el servicio externo simulado.
- De navegador del flujo completo, incluidos los errores.
- El control de calidad (`control-calidad`) sigue siendo obligatorio.

## Qué necesita autorización del usuario

Crear cuentas en servicios, contratar planes, crear bases de datos o buckets, enviar correos
reales, usar cualquier credencial y desplegar.
