// Altura de una zona en el mapa 3D (ADR 0007): cuánto cuesta, según datos que el territorio ya
// trae. Mezcla el nivel más exigente de sus objetivos (recordar, comprender, aplicar, transferir)
// con qué tan adentro del grafo de prerrequisitos está. No se agrega ningún campo al contenido.

/** Los niveles de objetivo del formato del territorio, repetidos porque el dominio no importa módulos. */
export type ObjectiveKind = 'remember' | 'understand' | 'apply' | 'transfer';

export type ZoneTier = 1 | 2 | 3 | 4;

const RANK: Record<ObjectiveKind, number> = { remember: 0, understand: 1, apply: 2, transfer: 3 };

export interface ZoneHeightInput {
	/** Niveles de los objetivos de la zona. */
	kinds: readonly ObjectiveKind[];
	/** Profundidad de la zona en los prerrequisitos (0 = raíz). */
	depth: number;
	/** La mayor profundidad del territorio. */
	maxDepth: number;
}

/** 1 = base, 2 = intermedio, 3 = avanzado, 4 = cumbre. */
export function zoneTier({ kinds, depth, maxDepth }: ZoneHeightInput): ZoneTier {
	const demand = Math.max(0, ...kinds.map((k) => RANK[k])) / 3;
	const reach = maxDepth > 0 ? Math.min(1, depth / maxDepth) : 0;
	const tier = 1 + Math.round(((demand + reach) / 2) * 3);
	return Math.min(4, Math.max(1, tier)) as ZoneTier;
}
