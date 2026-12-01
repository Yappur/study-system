import type { Scheduler } from '../application/ports/scheduler.port';
import type { Rating } from '../domain/rating';
import type { SchedulerState } from '../domain/review-card';

const DAY_MS = 24 * 60 * 60 * 1000;
const AGAIN_DAYS = 10 / (24 * 60);
const FIRST_INTERVAL_DAYS: Record<Exclude<Rating, 'again'>, number> = { hard: 1, good: 3, easy: 7 };
const GROWTH: Record<Exclude<Rating, 'again'>, number> = { hard: 1.2, good: 2.5, easy: 4 };
/** Retención en el momento del vencimiento, como el objetivo de FSRS. */
const RETENTION_AT_DUE = 0.9;

/**
 * Planificador simple y predecible para tests: intervalos fijos que crecen con cada acierto y
 * una curva de olvido exponencial. Cumple el contrato de Scheduler sin las cuentas de FSRS.
 */
export function makeMemoryScheduler(): Scheduler {
	return {
		next(state, rating, at) {
			const previous = intervalOf(state);
			const intervalDays =
				rating === 'again'
					? AGAIN_DAYS
					: previous === null
						? FIRST_INTERVAL_DAYS[rating]
						: Math.max(FIRST_INTERVAL_DAYS[rating], previous * GROWTH[rating]);
			return {
				state: { intervalDays, reviewedAt: at.toISOString() },
				due: new Date(at.getTime() + intervalDays * DAY_MS)
			};
		},
		retrievability(state, at) {
			const intervalDays = intervalOf(state);
			if (intervalDays === null || typeof state.reviewedAt !== 'string') return 0;
			const elapsedDays = Math.max(0, (at.getTime() - Date.parse(state.reviewedAt)) / DAY_MS);
			return RETENTION_AT_DUE ** (elapsedDays / intervalDays);
		}
	};
}

function intervalOf(state: SchedulerState | null): number | null {
	return typeof state?.intervalDays === 'number' ? state.intervalDays : null;
}
