import { type DueObjective, dueObjectives } from '../domain/due-queue';
import type { ReviewCardStore } from './ports/review-card-store.port';

export function makeGetDueObjectives({ cards }: { cards: ReviewCardStore }) {
	return async function getDueObjectives(now: Date): Promise<DueObjective[]> {
		return dueObjectives(await cards.getAll(), now);
	};
}
