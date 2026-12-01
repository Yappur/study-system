import type { AnyJournalEvent } from '#lib/modules/progress';
import { ratingFor } from '../domain/rating';
import type { ReviewCardStore } from './ports/review-card-store.port';
import type { Scheduler } from './ports/scheduler.port';

export interface ApplyAnswerDeps {
	cards: ReviewCardStore;
	scheduler: Scheduler;
}

/**
 * Actualiza la tarjeta del objetivo con una respuesta del diario. Tiene la forma de un
 * suscriptor de progress: recibe cualquier evento e ignora los que no le corresponden.
 */
export function makeApplyAnswer({ cards, scheduler }: ApplyAnswerDeps) {
	return async function applyAnswer(event: AnyJournalEvent): Promise<void> {
		if (event.type !== 'ExerciseAnswered') return;
		const rating = ratingFor(event.payload);
		if (!rating) return;

		const { objectiveId } = event.payload;
		const card = await cards.get(objectiveId);
		// Ya aplicado, o más viejo que lo aplicado (por ejemplo, llegó tarde al sincronizar):
		// aplicarlo ahora alteraría la historia. Ese caso se resuelve con rebuildCards.
		if (card && event.id <= card.lastEventId) return;

		const at = new Date(event.occurredAt);
		const next = scheduler.next(card?.state ?? null, rating, at);
		await cards.put({
			objectiveId,
			due: next.due.toISOString(),
			lastReviewedAt: event.occurredAt,
			lastEventId: event.id,
			reviews: (card?.reviews ?? 0) + 1,
			state: next.state
		});
	};
}
