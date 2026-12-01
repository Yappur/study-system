// Posición de cada zona (un concepto) en el mapa hexagonal (ux.md → «El mapa hexagonal»). El
// formato del territorio no trae coordenadas: las raíces van abajo a la izquierda y cada nivel de
// prerrequisitos se aleja de esa esquina. Es determinista: el mismo territorio se dibuja igual.

/** Radio del hexágono (centro a vértice), en unidades del SVG. */
export const HEX_SIZE = 30;
const WIDTH = Math.sqrt(3) * HEX_SIZE;
const ROW = 1.5 * HEX_SIZE;
/** Hexágonos de mar alrededor del territorio. */
const SEA_MARGIN = 1;

export interface HexInput<Id extends string> {
	/** En el orden del territorio: desempata a igual profundidad. */
	zones: readonly Id[];
	/** Profundidad de cada zona en el grafo de prerrequisitos (0 = raíz). */
	depth: ReadonlyMap<Id, number>;
}

export interface Point {
	x: number;
	y: number;
}

export interface HexLayout<Id extends string> {
	positions: Map<Id, Point>;
	/** Todos los hexágonos visibles, del territorio o no, para dibujar la grilla. */
	cells: Point[];
	width: number;
	height: number;
}

// Coordenadas axiales con r creciendo hacia arriba: las filas alternas quedan desplazadas medio
// hexágono, como pide el diseño.
const toPoint = (q: number, r: number): Point => ({ x: WIDTH * (q + r / 2), y: -ROW * r });

export function layoutHexMap<Id extends string>({ zones, depth }: HexInput<Id>): HexLayout<Id> {
	// Celdas candidatas en el cuadrante de arriba a la derecha del origen, de la más cercana a la
	// más lejana: cuanto más profunda la zona, más lejos queda de las raíces.
	const span = Math.ceil(Math.sqrt(zones.length)) * 2 + 1;
	const candidates: { q: number; r: number; d: number }[] = [];
	for (let r = 0; r <= span; r++) {
		for (let q = -Math.floor(r / 2); q <= span; q++) {
			const { x, y } = toPoint(q, r);
			candidates.push({ q, r, d: Math.hypot(x, y) });
		}
	}
	candidates.sort((a, b) => a.d - b.d || a.r - b.r || a.q - b.q);

	const ordered = zones
		.map((id, index) => ({ id, index, depth: depth.get(id) ?? 0 }))
		.sort((a, b) => a.depth - b.depth || a.index - b.index);

	const placed = new Map<Id, { q: number; r: number }>();
	ordered.forEach(({ id }, i) => {
		const cell = candidates[i];
		if (cell) placed.set(id, { q: cell.q, r: cell.r });
	});

	const qs = [...placed.values()];
	const minR = Math.min(0, ...qs.map((c) => c.r)) - SEA_MARGIN;
	const maxR = Math.max(0, ...qs.map((c) => c.r)) + SEA_MARGIN;
	const xs = qs.map((c) => toPoint(c.q, c.r).x);
	const minX = Math.min(0, ...xs) - WIDTH * SEA_MARGIN;
	const maxX = Math.max(0, ...xs) + WIDTH * SEA_MARGIN;

	const raw: Point[] = [];
	for (let r = minR; r <= maxR; r++) {
		const from = Math.ceil(minX / WIDTH - r / 2);
		const to = Math.floor(maxX / WIDTH - r / 2);
		for (let q = from; q <= to; q++) raw.push(toPoint(q, r));
	}

	// Corre todo para que el SVG empiece en (0, 0) con medio hexágono de borde.
	const left = Math.min(...raw.map((p) => p.x)) - WIDTH / 2;
	const top = Math.min(...raw.map((p) => p.y)) - HEX_SIZE;
	const shift = ({ x, y }: Point): Point => ({ x: round(x - left), y: round(y - top) });

	const cells = raw.map(shift);
	const positions = new Map([...placed].map(([id, c]) => [id, shift(toPoint(c.q, c.r))]));
	return {
		positions,
		cells,
		width: round(Math.max(...cells.map((p) => p.x)) + WIDTH / 2),
		height: round(Math.max(...cells.map((p) => p.y)) + HEX_SIZE)
	};
}

/** Vértices de un hexágono con punta arriba, para el atributo `points` de un polígono. */
export function hexPoints({ x, y }: Point, size = HEX_SIZE): string {
	return [90, 30, -30, -90, -150, 150]
		.map((deg) => {
			const rad = (deg * Math.PI) / 180;
			return `${round(x + size * Math.cos(rad))},${round(y - size * Math.sin(rad))}`;
		})
		.join(' ');
}

const round = (n: number) => Math.round(n * 100) / 100;

export interface DepthInput<Zone extends string, Item extends string> {
	/** Zona (concepto) de cada objetivo. */
	zoneOf: ReadonlyMap<Item, Zone>;
	/** Prerrequisitos entre objetivos; los que apuntan fuera del territorio se ignoran. */
	edges: readonly { from: Item; to: Item }[];
}

/**
 * Profundidad de cada zona: la del objetivo menos profundo que contiene. Se calcula sobre los
 * objetivos porque su grafo es acíclico (regla 4 del contenido); el de conceptos puede no serlo.
 */
export function zoneDepths<Zone extends string, Item extends string>({
	zoneOf,
	edges
}: DepthInput<Zone, Item>): Map<Zone, number> {
	const parents = new Map<Item, Item[]>();
	for (const e of edges) {
		if (zoneOf.has(e.from) && zoneOf.has(e.to)) {
			parents.set(e.to, [...(parents.get(e.to) ?? []), e.from]);
		}
	}
	const depth = new Map<Item, number>();
	const depthOf = (id: Item): number => {
		const cached = depth.get(id);
		if (cached !== undefined) return cached;
		const value = Math.max(-1, ...(parents.get(id) ?? []).map(depthOf)) + 1;
		depth.set(id, value);
		return value;
	};

	const result = new Map<Zone, number>();
	for (const [item, zone] of zoneOf) {
		const d = depthOf(item);
		result.set(zone, Math.min(result.get(zone) ?? d, d));
	}
	return result;
}
