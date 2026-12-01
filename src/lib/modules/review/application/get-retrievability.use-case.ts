import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ReviewCardStore } from './ports/review-card-store.port';
import type { Scheduler } from './ports/scheduler.port';

export interface GetRetrievabilityDeps {
	cards: ReviewCardStore;
	scheduler: Scheduler;
}

export function makeGetRetrievability({ cards, scheduler }: GetRetrievabilityDeps) {
	/** null si el objetivo todavía no tiene tarjeta (nunca se practicó). */
	return async function getRetrievability(
		objectiveId: ObjectiveId,
		now: Date
	): Promise<number | null> {
		const card = await cards.get(objectiveId);
		return card ? scheduler.retrievability(card.state, now) : null;
	};
}
