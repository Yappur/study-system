// API pública de motivation: la capa de juego. Solo lee knowledge, progress y review; las
// escrituras que dispara su UI (elegir el territorio, pausar la racha) las conecta la ruta con progress.

export { type GetStreakDeps, makeGetStreak } from './application/get-streak.use-case';
export {
	type GetTerritoryViewDeps,
	type MapZone,
	makeGetTerritoryView,
	type TerritoryView
} from './application/get-territory-view.use-case';
export type { NodeState } from './domain/node-state';
export { pauseRange, type Streak } from './domain/streak';
export { default as Archipelago } from './ui/Archipelago.svelte';
export { default as CompanionPicker } from './ui/CompanionPicker.svelte';
export { default as CompanionView } from './ui/CompanionView.svelte';
export { default as ExpeditionPanel } from './ui/ExpeditionPanel.svelte';
export { default as HexMap } from './ui/HexMap.svelte';
export { default as StreakBadge } from './ui/StreakBadge.svelte';
export { default as TerritoryExplorer } from './ui/TerritoryExplorer.svelte';
export { default as Welcome } from './ui/Welcome.svelte';
