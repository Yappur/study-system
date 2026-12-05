import type { Brand } from '#lib/shared/kernel/brand';
import type {
	ExerciseId,
	MisconceptionId,
	ObjectiveId,
	TerritoryId,
	Uuid
} from '#lib/shared/kernel/ids';

// Diario de eventos (data-model.md). Los eventos son inmutables: cambiar un payload exige subir
// su schemaVersion y seguir leyendo las versiones anteriores.

export type SessionId = Brand<string, 'SessionId'>;
export type Confidence = 1 | 2 | 3;
/** `diagnostic` se agregó en la v2 de ExerciseAnswered: el test adaptativo al empezar un territorio. */
export type AnswerContext = 'pretest' | 'practice' | 'review' | 'challenge' | 'diagnostic';

export interface JournalEvent<TType extends string, TPayload> {
	/** UUIDv7: ordenar por id es ordenar por momento de creación. */
	id: Uuid;
	type: TType;
	schemaVersion: number;
	/** ISO 8601 con el reloj del dispositivo. */
	occurredAt: string;
	payload: TPayload;
}

export type ObjectiveIntroduced = JournalEvent<
	'ObjectiveIntroduced',
	{
		objectiveId: ObjectiveId;
		/** `diagnostic` (v2): prerrequisito de un objetivo acertado en el diagnóstico. */
		via: 'pretest' | 'explanation' | 'diagnostic';
	}
>;

export type ExerciseAnswered = JournalEvent<
	'ExerciseAnswered',
	{
		exerciseId: ExerciseId;
		variantId?: string;
		objectiveId: ObjectiveId;
		/** Hace falta para «aciertos en sesiones distintas» (escalera de dominio). */
		sessionId: SessionId;
		context: AnswerContext;
		correct: boolean;
		confidence: Confidence;
		hintsUsed: number;
		misconceptionId?: MisconceptionId;
		durationMs: number;
		/** v3: el usuario se corrigió solo (tarjeta). Es evidencia débil. */
		selfGraded?: true;
	}
>;

export type ExplanationSelfChecked = JournalEvent<
	'ExplanationSelfChecked',
	{ objectiveId: ObjectiveId; checkedItems: number; totalItems: number }
>;

export type SessionStarted = JournalEvent<
	'SessionStarted',
	{ sessionId: SessionId; plannedMinutes: number }
>;

export type SessionCompleted = JournalEvent<
	'SessionCompleted',
	{ sessionId: SessionId; completedSteps: number }
>;

export type GoalSet = JournalEvent<
	'GoalSet',
	{ territoryId: TerritoryId; objectiveId?: ObjectiveId }
>;

/** `from` y `until` son fechas ISO 8601 (AAAA-MM-DD). */
export type StreakPaused = JournalEvent<'StreakPaused', { from: string; until: string }>;

export type AnyJournalEvent =
	| ObjectiveIntroduced
	| ExerciseAnswered
	| ExplanationSelfChecked
	| SessionStarted
	| SessionCompleted
	| GoalSet
	| StreakPaused;

export type JournalEventType = AnyJournalEvent['type'];
export type EventOfType<T extends JournalEventType> = Extract<AnyJournalEvent, { type: T }>;

/** Lo que entrega quien registra: el id, el momento y la versión los pone progress. */
export type NewJournalEvent = AnyJournalEvent extends infer E
	? E extends AnyJournalEvent
		? Pick<E, 'type' | 'payload'>
		: never
	: never;

/**
 * Historial de versiones:
 * - ObjectiveIntroduced v2: `via` suma `diagnostic`.
 * - ExerciseAnswered v2: `context` suma `diagnostic`.
 * En ambos casos la v2 solo amplía valores: un payload v1 es un payload v2 válido y se lee tal cual.
 * - ExerciseAnswered v3: suma `selfGraded`, opcional: ausente significa corregido por la app.
 */
export const CURRENT_SCHEMA_VERSION: { [T in JournalEventType]: number } = {
	ObjectiveIntroduced: 2,
	ExerciseAnswered: 3,
	ExplanationSelfChecked: 1,
	SessionStarted: 1,
	SessionCompleted: 1,
	GoalSet: 1,
	StreakPaused: 1
};

/**
 * Orden cronológico del diario. Los UUIDv7 tienen ancho fijo y empiezan por el instante, así
 * que comparar los textos alcanza; también ordena bien eventos que llegan de otro dispositivo.
 */
export function chronological<E extends AnyJournalEvent>(events: readonly E[]): E[] {
	return [...events].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** El objetivo al que se refiere el evento, si se refiere a uno (define qué maestría recalcular). */
export function objectiveOf(event: AnyJournalEvent): ObjectiveId | undefined {
	switch (event.type) {
		case 'ObjectiveIntroduced':
		case 'ExerciseAnswered':
		case 'ExplanationSelfChecked':
			return event.payload.objectiveId;
		default:
			return undefined;
	}
}
