import type { JournalReader, JournalWriter } from '../application/ports/journal-store.port';
import { type AnyJournalEvent, chronological, objectiveOf } from '../domain/journal-event';

/** Diario en memoria: para tests y para la composición de pruebas. */
export function makeMemoryJournalStore(): JournalWriter & JournalReader {
	const events = new Map<string, AnyJournalEvent>();
	const all = () => chronological([...events.values()]).map((event) => structuredClone(event));

	return {
		async append(event) {
			if (!events.has(event.id)) events.set(event.id, structuredClone(event));
		},
		async readSince(cursor) {
			return all().filter((event) => cursor === undefined || event.id > cursor);
		},
		async readByObjective(objectiveId) {
			return all().filter((event) => objectiveOf(event) === objectiveId);
		},
		async readByType(type) {
			// El filtro por `type` garantiza el tipo concreto; TypeScript no lo puede deducir.
			return all().filter((event) => event.type === type) as never;
		}
	};
}
