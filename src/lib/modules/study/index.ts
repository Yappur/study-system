// API pública de study: el planificador y el flujo de la sesión de estudio. El estado de la
// sesión es un valor inmutable; las funciones de dominio para leerlo se exportan tal cual.

export {
	type ActiveDiagnostic,
	type DiagnosticApi,
	type DiagnosticDeps,
	type DiagnosticInput,
	type DiagnosticQuestion,
	makeDiagnostic,
	type SubmittedDiagnosticAnswer
} from './application/diagnostic.use-case';
export {
	type FinishSessionDeps,
	makeFinishSession,
	NEXT_REVIEW_HORIZON_DAYS,
	type SessionSummary
} from './application/finish-session.use-case';
export {
	makePlanSession,
	type PlannedSession,
	type PlanRequest,
	type PlanSessionDeps,
	type PlanSessionError
} from './application/plan-session.use-case';
export {
	makePrepareStep,
	type PreparedStep,
	type PrepareStepDeps
} from './application/prepare-step.use-case';
export {
	type ActiveSession,
	makeStartSession,
	type StartSessionDeps
} from './application/start-session.use-case';
export {
	makeSubmitStep,
	type StepInput,
	type SubmittedStep
} from './application/submit-step.use-case';
export { DIAGNOSTIC_MAX_QUESTIONS } from './domain/diagnostic';
export {
	completedSteps,
	currentStep,
	isFinished,
	type StepOutcome,
	type StudySession
} from './domain/session';
export {
	DEFAULT_SESSION_MINUTES,
	type PlannedStep,
	SESSION_DURATIONS,
	type SessionPhase,
	type SessionPlan
} from './domain/session-plan';
export type { AnswerTally, ConfidenceTally, LevelChange } from './domain/session-summary';
// Diagnóstico inicial: la oferta del inicio y el test completo, para la ruta /diagnostic.
export { default as DiagnosticOffer } from './ui/DiagnosticOffer.svelte';
export { default as DiagnosticView } from './ui/DiagnosticView.svelte';
// Componente de la sesión completa, para la ruta /study.
export { default as StudySessionView } from './ui/StudySession.svelte';
export type { ShownStep, StudyApi } from './ui/session-state.svelte';
