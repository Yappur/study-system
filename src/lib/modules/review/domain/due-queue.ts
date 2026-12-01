import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ReviewCard } from './review-card';

export interface DueObjective {
	objectiveId: ObjectiveId;
	due: string;
}

/**
 * Objetivos vencidos, del más atrasado al más reciente. Los espejismos van primero, pero eso
 * lo decide el planificador de study con progress: review solo sabe de fechas.
 */
export function dueObjectives(cards: readonly ReviewCard[], now: Date): DueObjective[] {
	const limit = now.toISOString();
	return cards
		.filter((card) => card.due <= limit)
		.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
		.map(({ objectiveId, due }) => ({ objectiveId, due }));
}
