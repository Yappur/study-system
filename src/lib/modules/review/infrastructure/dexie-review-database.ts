import { Dexie, type EntityTable } from 'dexie';
import type { ReviewCard } from '../domain/review-card';

export type ReviewDatabase = Dexie & {
	reviewCards: EntityTable<ReviewCard, 'objectiveId'>;
};

/** Base propia de review: no comparte la de progress (cada módulo es dueño de sus datos). */
export const REVIEW_DATABASE_NAME = 'atlas-review';

export function openReviewDatabase(
	name = REVIEW_DATABASE_NAME,
	options?: ConstructorParameters<typeof Dexie>[1]
): ReviewDatabase {
	const db = new Dexie(name, options) as ReviewDatabase;
	// Cambiar este esquema exige una versión nueva, nunca editar la 1.
	db.version(1).stores({ reviewCards: 'objectiveId, due' });
	return db;
}
