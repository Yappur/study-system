import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ReviewCardStore } from '../application/ports/review-card-store.port';
import type { ReviewCard } from '../domain/review-card';

export function makeMemoryReviewCardStore(): ReviewCardStore {
	const cards = new Map<ObjectiveId, ReviewCard>();
	return {
		async get(objectiveId) {
			const card = cards.get(objectiveId);
			return card && structuredClone(card);
		},
		async getAll() {
			return [...cards.values()].map((card) => structuredClone(card));
		},
		async put(card) {
			cards.set(card.objectiveId, structuredClone(card));
		},
		async clear() {
			cards.clear();
		}
	};
}
