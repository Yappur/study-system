import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ReviewCard } from '../../domain/review-card';

/** Caché de la proyección FSRS: se puede borrar y recalcular desde el diario de progress. */
export interface ReviewCardStore {
	get(objectiveId: ObjectiveId): Promise<ReviewCard | undefined>;
	getAll(): Promise<ReviewCard[]>;
	put(card: ReviewCard): Promise<void>;
	clear(): Promise<void>;
}
