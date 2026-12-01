# 0004 — Contenido como archivos estáticos versionados en el repo

- Estado: aceptado
- Fecha: 2026-12-01

## Contexto

El contenido es igual para todos los usuarios, cambia con poca frecuencia y necesita revisión antes de publicarse. Tiene que estar disponible offline.

## Decisión

- Cada territorio es un archivo JSON en `content/territories/<id>/`, versionado con Git.
- `pnpm content:build` valida, genera las variantes numéricas y publica archivos estáticos.
- No hay base de datos de contenido ni CMS en esta etapa.

## Consecuencias

**Se gana**
- Revisión de contenido con el mismo flujo que el código (diffs, PRs, historial).
- Distribución por CDN, cacheable por el service worker, sin costo de base de datos.
- Validación automática en CI.
- Claude Code puede crear y editar territorios directamente en el repo.

**Se pierde**
- Solo quien tiene acceso al repo puede crear contenido.
- Publicar contenido nuevo requiere un deploy.

## Cuándo revisar esta decisión

Si personas sin conocimiento técnico necesitan crear contenido, o si el catálogo supera unos 50 territorios, evaluar un editor dentro de la app o un CMS.
