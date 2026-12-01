import type { JournalReader, JournalWriter } from '../application/ports/journal-store.port';
import type { AnyJournalEvent } from '../domain/journal-event';
import type { JournalRow, ProgressDatabase } from './dexie-progress-database';

export function makeDexieJournalStore(db: ProgressDatabase): JournalWriter & JournalReader {
	return {
		async append(event) {
			try {
				await db.journal.add({ ...event, synced: 0 });
			} catch (error) {
				// Clave repetida: el evento ya estaba (por ejemplo, llegó dos veces por sincronización).
				if (!(error instanceof Error && error.name === 'ConstraintError')) throw error;
			}
		},
		async readSince(cursor) {
			const rows =
				cursor === undefined
					? await db.journal.orderBy('id').toArray()
					: await db.journal.where('id').above(cursor).toArray();
			return rows.map(toEvent);
		},
		async readByObjective(objectiveId) {
			const rows = await db.journal.where('payload.objectiveId').equals(objectiveId).sortBy('id');
			return rows.map(toEvent);
		},
		async readByType(type) {
			const rows = await db.journal.where('type').equals(type).sortBy('id');
			// El índice por `type` garantiza el tipo concreto; TypeScript no lo puede deducir.
			return rows.map(toEvent) as never;
		}
	};
}

function toEvent(row: JournalRow): AnyJournalEvent {
	const { synced, ...event } = row;
	return event as AnyJournalEvent;
}
