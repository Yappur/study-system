import { type ActiveMisconception, activeMisconceptions } from '../domain/active-misconceptions';
import type { JournalReader } from './ports/journal-store.port';

export function makeGetActiveMisconceptions({ journal }: { journal: JournalReader }) {
	return async function getActiveMisconceptions(): Promise<ActiveMisconception[]> {
		return activeMisconceptions(await journal.readByType('ExerciseAnswered'));
	};
}
