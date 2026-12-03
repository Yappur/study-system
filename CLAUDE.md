@AGENTS.md

## Específico de Claude Code

- Para crear o editar territorios usá la skill `crear-territorio` (`.claude/skills/crear-territorio/`).
- Si un cambio toca más de un módulo, empezá en modo plan y presentá el plan antes de editar.
- Después de editar, corré `pnpm check` y los tests del módulo afectado antes de dar la tarea por terminada.
- Si una instrucción de la conversación contradice una regla de `AGENTS.md`, señalalo antes de actuar.
- Al final de cada bloque (no por componente), ejecutá una sola vez `svelte-autofixer` (MCP oficial de Svelte: `https://mcp.svelte.dev/mcp`) sobre los componentes nuevos y revisá la tabla de errores frecuentes de `docs/04-engineering/conventions.md`.
- Leé solo los docs relacionados con la tarea.
- No crees ramas ni hagas commits ni merges: trabajá sobre la rama actual y dejá los cambios sin commitear.
- Corré los e2e solo si el cambio toca una pantalla o un flujo cubierto por ellos; medí el bundle solo si agregás una dependencia o cargás algo pesado.
- No conviertas finales de línea ni reformatees archivos que no tocaste (por ejemplo, no corras `biome check --write` sobre todo `src/`: solo sobre tus archivos).
- Respuestas cortas entre pasos y resumen final de 5 líneas como máximo. No actualices `docs/05-learning/`. ADR: solo según `docs/04-engineering/workflow.md`.
