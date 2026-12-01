import type { Uuid } from '#lib/shared/kernel/ids';
import type { AnyJournalEvent } from '../domain/journal-event';
import type { JournalReader } from './ports/journal-store.port';

export function makeReadJournal({ journal }: { journal: JournalReader }) {
	/** Eventos posteriores a `since` (el id del último evento ya procesado). */
	return function readJournal(since?: Uuid): Promise<AnyJournalEvent[]> {
		return journal.readSince(since);
	};
}
