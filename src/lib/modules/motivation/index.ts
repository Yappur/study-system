// API pública de motivation: la capa de juego. Solo lee knowledge, progress y review; las
// escrituras que dispara su UI (fijar meta, pausar la racha) las conecta la ruta con progress.

export { type GetStreakDeps, makeGetStreak } from './application/get-streak.use-case';
export {
	type GetTerritoryViewDeps,
	type MapNode,
	makeGetTerritoryView,
	type TerritoryView
} from './application/get-territory-view.use-case';
export type { NodeState } from './domain/node-state';
export { pauseRange, type Streak } from './domain/streak';
export { default as StreakBadge } from './ui/StreakBadge.svelte';
export { default as TerritoryExplorer } from './ui/TerritoryExplorer.svelte';
