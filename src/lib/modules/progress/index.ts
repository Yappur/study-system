// API pública de progress: la única fuente de verdad del usuario. Los adaptadores (Dexie,
// memoria) no se exportan: solo la raíz de composición los instancia.

export {
	type EventFeed,
	type JournalListener,
	makeEventFeed
} from './application/event-feed';
export {
	type ExplanationRequirement,
	explanationRequirementFrom
} from './application/explanation-requirement';
export { makeGetActiveMisconceptions } from './application/get-active-misconceptions.use-case';
export { type DateRange, makeGetCalibration } from './application/get-calibration.use-case';
export { makeGetMastery } from './application/get-mastery.use-case';
export { makeGetMasteryMap } from './application/get-mastery-map.use-case';
export { makeGetPendingMirages } from './application/get-pending-mirages.use-case';
export type { JournalReader, JournalWriter } from './application/ports/journal-store.port';
export type { MasteryStore } from './application/ports/mastery-store.port';
export type { PreferenceStore } from './application/ports/preference-store.port';
export { makeReadJournal } from './application/read-journal.use-case';
export { makeRebuildProjections } from './application/rebuild-projections.use-case';
export { makeRecordEvent, type RecordEventDeps } from './application/record-event.use-case';
export type { ActiveMisconception } from './domain/active-misconceptions';
export type { Calibration, ConfidenceBucket } from './domain/calibration';
export type {
	AnswerContext,
	AnyJournalEvent,
	Confidence,
	EventOfType,
	ExerciseAnswered,
	JournalEventType,
	NewJournalEvent,
	SessionId
} from './domain/journal-event';
// Reglas de la escalera que otros módulos necesitan sin duplicarlas: knowledge recibe los
// objetivos en `solid` e isFading combina el nivel con la retención que calcula review.
export {
	DIAGNOSTIC_MIN_CONFIDENCE,
	FADING_RETRIEVABILITY_THRESHOLD,
	isAtLeast,
	isDiagnosticPass,
	isFading,
	MASTERY_LEVELS,
	type MasteryLevel,
	type ObjectiveMastery
} from './domain/mastery';
export type { PendingMirage } from './domain/mirage';
