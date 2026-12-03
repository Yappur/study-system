import type { NodeState } from '../domain/node-state';

/** Cómo se dibuja cada estado (ux.md → «Estados»): una tabla para el mapa, la lista y la leyenda. */
export const ZONE_STYLE: Record<NodeState, { hex: string; dashed: boolean; chip: string }> = {
	conquered: { hex: 'fill-leaf stroke-text/50', dashed: false, chip: 'bg-leaf text-leaf-ink' },
	eroding: { hex: 'stroke-sand', dashed: true, chip: 'bg-erode text-text' },
	progress: { hex: 'fill-sun stroke-text/50', dashed: false, chip: 'bg-sun text-sun-ink' },
	open: { hex: 'fill-sand stroke-text/50', dashed: false, chip: 'bg-sand text-sun-ink' },
	fog: { hex: 'fill-fog-tile stroke-grid', dashed: false, chip: 'bg-fog-tile text-muted' }
};

/** La leyenda muestra los cuatro estados visibles; la niebla se explica sola. */
export const LEGEND: readonly NodeState[] = ['conquered', 'progress', 'open', 'eroding'];

/** Color de la cara de arriba de cada hexágono en el dibujo isométrico (ux.md → «Tokens»). */
export const TERRAIN_FILL: Record<NodeState, string> = {
	fog: 'var(--color-mist)',
	open: 'var(--color-sand)',
	progress: 'var(--color-sun)',
	conquered: 'var(--color-leaf)',
	eroding: 'var(--color-erode)'
};
