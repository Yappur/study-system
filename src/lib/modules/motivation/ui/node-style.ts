import type { NodeState } from '../domain/node-state';

/** Clases de Tailwind por estado: una sola tabla para el mapa, la lista y la leyenda. */
export const NODE_STYLE: Record<NodeState, { fill: string; stroke: string; chip: string }> = {
	fog: { fill: 'fill-fog/40', stroke: 'stroke-fog', chip: 'bg-fog/40 text-muted' },
	open: {
		fill: 'fill-card',
		stroke: 'stroke-accent',
		chip: 'bg-card text-accent border border-accent'
	},
	progress: {
		fill: 'fill-accent-soft',
		stroke: 'stroke-accent',
		chip: 'bg-accent-soft text-accent'
	},
	conquered: { fill: 'fill-success', stroke: 'stroke-success', chip: 'bg-success text-white' },
	eroding: { fill: 'fill-warn-soft', stroke: 'stroke-warn', chip: 'bg-warn-soft text-warn' }
};

export const NODE_STATES: readonly NodeState[] = [
	'fog',
	'open',
	'progress',
	'conquered',
	'eroding'
];
