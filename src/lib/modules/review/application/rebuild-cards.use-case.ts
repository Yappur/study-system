import type { makeReadJournal } from '#lib/modules/progress';
import { makeApplyAnswer } from './apply-answer.use-case';
import type { ReviewCardStore } from './ports/review-card-store.port';
import type { Scheduler } from './ports/scheduler.port';

export interface RebuildCardsDeps {
	cards: ReviewCardStore;
	scheduler: Scheduler;
	readJournal: ReturnType<typeof makeReadJournal>;
}

/**
 * Recalcula todas las tarjetas desde el diario. Para recuperación: caché perdida, cambio de
 * parámetros de FSRS o eventos que llegaron fuera de orden.
 */
export function makeRebuildCards({ cards, scheduler, readJournal }: RebuildCardsDeps) {
	const applyAnswer = makeApplyAnswer({ cards, scheduler });
	return async function rebuildCards(): Promise<void> {
		await cards.clear();
		for (const event of await readJournal()) await applyAnswer(event);
	};
}
