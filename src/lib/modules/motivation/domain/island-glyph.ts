// Dibujo isométrico chico de una isla (el glifo de la tarjeta del archipiélago). Toma las
// posiciones del mapa hexagonal y las proyecta como prismas: cuanto más lejos de las raíces,
// más alto el hexágono (la misma idea de «altura = dificultad» que usará el mapa 3D). Es una
// función pura: el componente solo dibuja los puntos.

import { HEX_SIZE } from './hex-layout';
import type { NodeState } from './node-state';

/** Achatamiento vertical de la vista isométrica. */
const SQUASH = 0.58;
/** Altura del prisma por nivel de lejanía, como fracción del radio del hexágono. */
const HEIGHTS = [0.25, 0.5, 0.85, 1.3] as const;
const TALLEST = 1.3;

export interface GlyphZone {
	conceptId: string;
	x: number;
	y: number;
	state: NodeState;
}

export interface GlyphCell {
	id: string;
	state: NodeState;
	/** 1 a 4: cuánto se aleja de las raíces del territorio. */
	tier: number;
	top: string;
	left: string;
	right: string;
	/** Nube que cubre el hexágono si está bajo la niebla. */
	cloud: { cx: number; cy: number; rx: number; ry: number } | null;
}

export interface IslandGlyph {
	cells: GlyphCell[];
	width: number;
	height: number;
}

const points = (list: readonly (readonly [number, number])[]) =>
	list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export function layoutIslandGlyph(zones: readonly GlyphZone[]): IslandGlyph {
	if (zones.length === 0) return { cells: [], width: 0, height: 0 };
	const r = HEX_SIZE;
	const halfWidth = (Math.sqrt(3) * r) / 2;
	const tallest = r * TALLEST;
	const rootX = Math.min(...zones.map((z) => z.x));
	const rootY = Math.max(...zones.map((z) => z.y));
	const reach = (z: GlyphZone) => Math.hypot(z.x - rootX, z.y - rootY);
	const farthest = Math.max(...zones.map(reach), 1);

	const minX = Math.min(...zones.map((z) => z.x)) - halfWidth;
	const minY = Math.min(...zones.map((z) => z.y * SQUASH)) - r * SQUASH - tallest;
	const width = Math.max(...zones.map((z) => z.x)) + halfWidth - minX;
	const height = Math.max(...zones.map((z) => z.y * SQUASH)) + r * SQUASH - minY;

	// De atrás hacia adelante: los hexágonos del frente tapan a los de atrás.
	const cells = [...zones]
		.sort((a, b) => a.y - b.y || a.x - b.x)
		.map((zone): GlyphCell => {
			const tier = Math.min(4, 1 + Math.floor((reach(zone) / farthest) * 3.999));
			const lift = r * (HEIGHTS[tier - 1] ?? TALLEST);
			const cx = zone.x - minX;
			const ground = zone.y * SQUASH - minY;
			const vertex = (cy: number, i: number) => {
				const angle = ((-90 + 60 * i) * Math.PI) / 180;
				return [cx + r * Math.cos(angle), cy + r * SQUASH * Math.sin(angle)] as const;
			};
			const upper = [0, 1, 2, 3, 4, 5].map((i) => vertex(ground - lift, i));
			const lower = [0, 1, 2, 3, 4, 5].map((i) => vertex(ground, i));
			const [, , u2, u3, u4] = upper;
			const [, , l2, l3, l4] = lower;
			return {
				id: zone.conceptId,
				state: zone.state,
				tier,
				top: points(upper),
				left: points([u4, u3, l3, l4].map((p) => p ?? [0, 0])),
				right: points([u3, u2, l2, l3].map((p) => p ?? [0, 0])),
				cloud:
					zone.state === 'fog'
						? { cx, cy: ground - lift - r * 0.2, rx: r * 1.15, ry: r * 0.85 }
						: null
			};
		});
	return { cells, width, height };
}
