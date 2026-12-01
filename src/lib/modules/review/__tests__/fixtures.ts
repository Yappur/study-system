import type { ExerciseAnswered, SessionId } from '#lib/modules/progress';
import type { ExerciseId, ObjectiveId, Uuid } from '#lib/shared/kernel/ids';

export const oid = (id: string) => id as ObjectiveId;
export const OBJECTIVE = oid('calcular-cateto');
export const DAY = 24 * 60 * 60 * 1000;
export const START = Date.parse('2026-12-01T10:00:00.000Z');

let counter = 0;
/** Ids crecientes con formato UUIDv7: el orden de creación es el orden del diario. */
export function nextId(): Uuid {
	counter++;
	return `00000000-0000-7000-8000-${counter.toString().padStart(12, '0')}` as Uuid;
}

export function answered(
	payload: Partial<ExerciseAnswered['payload']> & { day?: number } = {}
): ExerciseAnswered {
	const { day = 0, ...rest } = payload;
	return {
		id: nextId(),
		type: 'ExerciseAnswered',
		schemaVersion: 1,
		occurredAt: new Date(START + day * DAY).toISOString(),
		payload: {
			exerciseId: 'cateto-seno-01' as ExerciseId,
			objectiveId: OBJECTIVE,
			sessionId: `sesion-${day}` as SessionId,
			context: 'practice',
			correct: true,
			confidence: 2,
			hintsUsed: 0,
			durationMs: 10_000,
			...rest
		}
	};
}

export const daysAfterStart = (days: number) => new Date(START + days * DAY);
