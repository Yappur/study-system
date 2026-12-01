import type { NodeState } from '../domain/node-state';

/** Cómo se dibuja cada estado (ux.md → «Estados»): una tabla para el mapa, la lista y la leyenda. */
export const ZONE_STYLE: Record<NodeState, { hex: string; dashed: boolean; chip: string }> = {
	conquered: {
		hex: 'fill-primary stroke-primary-edge',
		dashed: false,
		chip: 'bg-primary text-primary-ink'
	},
	eroding: { hex: 'stroke-primary', dashed: true, chip: 'bg-erode text-text' },
	progress: {
		hex: 'fill-progress-fill stroke-progress',
		dashed: false,
		chip: 'bg-progress-fill text-progress'
	},
	open: { hex: 'fill-surface stroke-text/60', dashed: true, chip: 'bg-surface-2 text-text' },
	fog: { hex: 'fill-fog-tile stroke-grid', dashed: false, chip: 'bg-fog-tile text-muted' }
};

/** La leyenda muestra los cuatro estados visibles; la niebla se explica sola. */
export const LEGEND: readonly NodeState[] = ['conquered', 'progress', 'open', 'eroding'];
