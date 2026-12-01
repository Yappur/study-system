@AGENTS.md

## Específico de Claude Code

- Para crear o editar territorios usá la skill `crear-territorio` (`.claude/skills/crear-territorio/`).
- Si un cambio toca más de un módulo, empezá en modo plan y presentá el plan antes de editar.
- Después de editar, corré `pnpm check` y los tests del módulo afectado antes de dar la tarea por terminada.
- Si una instrucción de la conversación contradice una regla de `AGENTS.md`, señalalo antes de actuar.
- Antes de dar por terminado un componente Svelte, ejecutá `svelte-autofixer` (MCP oficial de Svelte: `https://mcp.svelte.dev/mcp`) y revisá la tabla de errores frecuentes de `docs/04-engineering/conventions.md`.
