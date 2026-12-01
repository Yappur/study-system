import { type Calibration, computeCalibration } from '../domain/calibration';
import type { JournalReader } from './ports/journal-store.port';

export interface DateRange {
	/** ISO 8601, incluido. */
	from?: string;
	/** ISO 8601, excluido. */
	until?: string;
}

/** Con un rango se puede comparar la calibración entre semanas (criterio de éxito del MVP). */
export function makeGetCalibration({ journal }: { journal: JournalReader }) {
	return async function getCalibration({ from, until }: DateRange = {}): Promise<Calibration> {
		const answers = await journal.readByType('ExerciseAnswered');
		return computeCalibration(
			answers.filter(
				({ occurredAt }) =>
					(from === undefined || occurredAt >= from) && (until === undefined || occurredAt < until)
			)
		);
	};
}
