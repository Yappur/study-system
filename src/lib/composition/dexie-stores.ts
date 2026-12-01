import { makeDexieJournalStore } from '#lib/modules/progress/infrastructure/dexie-journal-store';
import { makeDexieMasteryStore } from '#lib/modules/progress/infrastructure/dexie-mastery-store';
import { makeDexiePreferenceStore } from '#lib/modules/progress/infrastructure/dexie-preference-store';
import { openProgressDatabase } from '#lib/modules/progress/infrastructure/dexie-progress-database';
import { makeDexieReviewCardStore } from '#lib/modules/review/infrastructure/dexie-review-card-store';
import { openReviewDatabase } from '#lib/modules/review/infrastructure/dexie-review-database';

// Todos los adaptadores de Dexie juntos: browser.ts pide este archivo con import(), así Dexie
// viaja en su propio chunk y no cuenta en el JS inicial de ninguna ruta (ADR 0005).
export function openDexieStores() {
	const progressDb = openProgressDatabase();
	return {
		journal: makeDexieJournalStore(progressDb),
		mastery: makeDexieMasteryStore(progressDb),
		preferences: makeDexiePreferenceStore(progressDb),
		cards: makeDexieReviewCardStore(openReviewDatabase())
	};
}
