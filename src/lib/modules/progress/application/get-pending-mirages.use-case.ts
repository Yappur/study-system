import { type PendingMirage, pendingMirages } from '../domain/mirage';
import type { JournalReader } from './ports/journal-store.port';

/** Para que el planificador ponga primero los espejismos al reclamar repasos. */
export function makeGetPendingMirages({ journal }: { journal: JournalReader }) {
	return async function getPendingMirages(): Promise<PendingMirage[]> {
		return pendingMirages(await journal.readByType('ExerciseAnswered'));
	};
}
