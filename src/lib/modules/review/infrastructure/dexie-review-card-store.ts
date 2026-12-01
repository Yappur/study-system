import type { ReviewCardStore } from '../application/ports/review-card-store.port';
import type { ReviewDatabase } from './dexie-review-database';

export function makeDexieReviewCardStore(db: ReviewDatabase): ReviewCardStore {
	return {
		get: (objectiveId) => db.reviewCards.get(objectiveId),
		getAll: () => db.reviewCards.toArray(),
		async put(card) {
			await db.reviewCards.put(card);
		},
		clear: () => db.reviewCards.clear()
	};
}
