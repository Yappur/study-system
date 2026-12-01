@AGENTS.md

## Específico de Claude Code

- Para crear o editar territorios usá la skill `crear-territorio` (`.claude/skills/crear-territorio/`).
- Si un cambio toca más de un módulo, empezá en modo plan y presentá el plan antes de editar.
- Después de editar, corré `pnpm check` y los tests del módulo afectado antes de dar la tarea por terminada.
- Si una instrucción de la conversación contradice una regla de `AGENTS.md`, señalalo antes de actuar.
- Al final de cada bloque (no por componente), ejecutá una sola vez `svelte-autofixer` (MCP oficial de Svelte: `https://mcp.svelte.dev/mcp`) sobre los componentes nuevos y revisá la tabla de errores frecuentes de `docs/04-engineering/conventions.md`.
- Leé solo los docs relacionados con la tarea. Hacé un commit por funcionalidad o módulo, no por capa.
- Respuestas cortas entre pasos y resumen final de 10 líneas como máximo. Guías en `docs/05-learning/` y ADR: solo según `docs/04-engineering/workflow.md`.
