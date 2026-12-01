import type { MasteryStore } from '../application/ports/mastery-store.port';
import type { ProgressDatabase } from './dexie-progress-database';

export function makeDexieMasteryStore(db: ProgressDatabase): MasteryStore {
	return {
		get: (objectiveId) => db.mastery.get(objectiveId),
		getAll: () => db.mastery.toArray(),
		async put(mastery) {
			await db.mastery.put(mastery);
		},
		clear: () => db.mastery.clear()
	};
}
