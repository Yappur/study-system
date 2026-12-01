import type { ExerciseId, MisconceptionId, ObjectiveId, Uuid } from '#lib/shared/kernel/ids';
import type {
	AnyJournalEvent,
	ExerciseAnswered,
	ExplanationSelfChecked,
	ObjectiveIntroduced,
	SessionId
} from '../domain/journal-event';

export const oid = (id: string) => id as ObjectiveId;
export const sid = (id: string) => id as SessionId;
export const mid = (id: string) => id as MisconceptionId;

export const OBJECTIVE = oid('calcular-cateto');
export const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse('2026-12-01T10:00:00.000Z');

let counter = 0;
/** Ids crecientes con el formato de un UUIDv7, para que ordenar por id siga el orden de creación. */
function nextId(): Uuid {
	counter++;
	return `00000000-0000-7000-8000-${counter.toString().padStart(12, '0')}` as Uuid;
}

const at = (day: number) => new Date(START + day * DAY).toISOString();

export function answered(
	payload: Partial<ExerciseAnswered['payload']> & { day?: number } = {}
): ExerciseAnswered {
	const { day = 0, ...rest } = payload;
	return {
		id: nextId(),
		type: 'ExerciseAnswered',
		schemaVersion: 2,
		occurredAt: at(day),
		payload: {
			exerciseId: 'cateto-seno-01' as ExerciseId,
			objectiveId: OBJECTIVE,
			sessionId: sid(`sesion-dia-${day}`),
			context: 'practice',
			correct: true,
			confidence: 2,
			hintsUsed: 0,
			durationMs: 20_000,
			...rest
		}
	};
}

export function introduced(
	day = 0,
	via: ObjectiveIntroduced['payload']['via'] = 'explanation'
): ObjectiveIntroduced {
	return {
		id: nextId(),
		type: 'ObjectiveIntroduced',
		schemaVersion: 2,
		occurredAt: at(day),
		payload: { objectiveId: OBJECTIVE, via }
	};
}

export function selfChecked(checkedItems: number, totalItems = 3, day = 0): ExplanationSelfChecked {
	return {
		id: nextId(),
		type: 'ExplanationSelfChecked',
		schemaVersion: 1,
		occurredAt: at(day),
		payload: { objectiveId: OBJECTIVE, checkedItems, totalItems }
	};
}

export function sessionStarted(day = 0): AnyJournalEvent {
	return {
		id: nextId(),
		type: 'SessionStarted',
		schemaVersion: 1,
		occurredAt: at(day),
		payload: { sessionId: sid(`sesion-dia-${day}`), plannedMinutes: 20 }
	};
}
