// Qué logros merecen una celebración al abrir el mapa: las zonas que ahora están conquistadas y
// la última vez que se vio la isla no. Compara contra lo visto, no contra el diario: es solo de la
// vista. La primera vez que se ve una isla no hay nada que celebrar.

import type { NodeState } from './node-state';

export const isWon = (state: NodeState) => state === 'conquered';

export function newlyWon(
	zones: readonly { conceptId: string; state: NodeState }[],
	previouslyWon: ReadonlySet<string> | null
): string[] {
	if (!previouslyWon) return [];
	return zones
		.filter((z) => isWon(z.state) && !previouslyWon.has(z.conceptId))
		.map((z) => z.conceptId);
}
