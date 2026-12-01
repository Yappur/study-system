import type { makeReadJournal } from '#lib/modules/progress';
import type { Clock } from '#lib/shared/kernel/clock';
import { computeStreak, MIN_STEPS_FOR_STREAK, type Streak } from '../domain/streak';

export interface GetStreakDeps {
	clock: Clock;
	readJournal: ReturnType<typeof makeReadJournal>;
	/** Día de calendario local (AAAA-MM-DD) de un instante: depende de la zona horaria. */
	localDay: (at: Date) => string;
}

/** Deriva la racha de `SessionCompleted` y `StreakPaused` (data-model.md → proyecciones). */
export function makeGetStreak({ clock, readJournal, localDay }: GetStreakDeps) {
	return async function getStreak(): Promise<Streak> {
		const studyDays: string[] = [];
		const pauses: { from: string; until: string }[] = [];
		for (const event of await readJournal()) {
			if (
				event.type === 'SessionCompleted' &&
				event.payload.completedSteps >= MIN_STEPS_FOR_STREAK
			) {
				studyDays.push(localDay(new Date(event.occurredAt)));
			}
			if (event.type === 'StreakPaused') pauses.push(event.payload);
		}
		return computeStreak({ studyDays, pauses, today: localDay(clock.now()) });
	};
}
