import type { ObjectiveId } from '#lib/shared/kernel/ids';

// Posición de cada objetivo en el mapa. El formato del territorio no trae coordenadas: se ubican
// en capas según la profundidad en el grafo de prerrequisitos, de arriba (las bases) hacia abajo.
// Es determinista: el mismo territorio se dibuja siempre igual.

export const LAYER_GAP = 110;
export const COLUMN_GAP = 170;
export const MARGIN = 90;

export interface LayoutInput {
	objectives: readonly ObjectiveId[];
	/** Prerrequisitos dentro del territorio (los externos ya filtrados). */
	edges: readonly { from: ObjectiveId; to: ObjectiveId; required: boolean }[];
}

export interface PlacedNode {
	objectiveId: ObjectiveId;
	layer: number;
	x: number;
	y: number;
	requires: ObjectiveId[];
	unlocks: ObjectiveId[];
}

export interface MapLayout {
	nodes: PlacedNode[];
	width: number;
	height: number;
}

export function layoutMap({ objectives, edges }: LayoutInput): MapLayout {
	const known = new Set(objectives);
	const inner = edges.filter((e) => known.has(e.from) && known.has(e.to));
	const parents = new Map<ObjectiveId, ObjectiveId[]>();
	for (const e of inner) parents.set(e.to, [...(parents.get(e.to) ?? []), e.from]);

	// El grafo es acíclico (regla 4 del contenido), así que la recursión termina.
	const depth = new Map<ObjectiveId, number>();
	const depthOf = (id: ObjectiveId): number => {
		const cached = depth.get(id);
		if (cached !== undefined) return cached;
		const value = Math.max(-1, ...(parents.get(id) ?? []).map(depthOf)) + 1;
		depth.set(id, value);
		return value;
	};

	const layers: ObjectiveId[][] = [];
	for (const id of objectives) {
		const layer = depthOf(id);
		layers[layer] = [...(layers[layer] ?? []), id];
	}

	const widest = Math.max(1, ...layers.map((l) => l?.length ?? 0));
	const width = MARGIN * 2 + (widest - 1) * COLUMN_GAP;
	const nodes: PlacedNode[] = [];
	layers.forEach((ids = [], layer) => {
		const offset = (width - (ids.length - 1) * COLUMN_GAP) / 2;
		ids.forEach((objectiveId, column) => {
			nodes.push({
				objectiveId,
				layer,
				x: offset + column * COLUMN_GAP,
				y: MARGIN + layer * LAYER_GAP,
				requires: inner.filter((e) => e.to === objectiveId).map((e) => e.from),
				unlocks: inner.filter((e) => e.from === objectiveId).map((e) => e.to)
			});
		});
	});

	return { nodes, width, height: MARGIN * 2 + Math.max(0, layers.length - 1) * LAYER_GAP };
}
