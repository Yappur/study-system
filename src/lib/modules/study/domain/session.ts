import type { ExerciseId, ObjectiveId } from '#lib/shared/kernel/ids';
import type { PlannedStep, SessionPlan } from './session-plan';

// Estado de una sesión en curso. Es inmutable: cada paso devuelve una sesión nueva, así la UI
// guarda una sola referencia en $state y el historial no se pisa.

export type Confidence = 1 | 2 | 3;

export type StepOutcome =
	| {
			kind: 'answered';
			step: PlannedStep;
			exerciseId: ExerciseId;
			correct: boolean;
			confidence: Confidence;
			hintsUsed: number;
			selfGraded?: true;
	  }
	| { kind: 'read'; step: PlannedStep }
	| { kind: 'self-checked'; step: PlannedStep; checkedItems: number; totalItems: number }
	/** El contenido no tenía un ejercicio para ese paso: se saltea sin contar. */
	| { kind: 'skipped'; step: PlannedStep };

export interface StudySession {
	sessionId: string;
	startedAt: string;
	plan: SessionPlan;
	outcomes: readonly StepOutcome[];
}

export function startSessionState(
	sessionId: string,
	startedAt: string,
	plan: SessionPlan
): StudySession {
	return { sessionId, startedAt, plan, outcomes: [] };
}

export function currentStep(session: StudySession): PlannedStep | null {
	return session.plan.steps[session.outcomes.length] ?? null;
}

export function isFinished(session: StudySession): boolean {
	return currentStep(session) === null;
}

export function withOutcome(session: StudySession, outcome: StepOutcome): StudySession {
	// Se compara por contenido y no por referencia: la UI puede envolver el paso en un proxy.
	const step = currentStep(session);
	if (
		!step ||
		step.phase !== outcome.step.phase ||
		step.kind !== outcome.step.kind ||
		step.objectiveId !== outcome.step.objectiveId
	) {
		throw new Error('El resultado no corresponde al paso actual de la sesión.');
	}
	return { ...session, outcomes: [...session.outcomes, outcome] };
}

/** Ejercicios ya presentados: no se repiten dentro de la sesión mientras haya otros. */
export function seenExercises(session: StudySession): ExerciseId[] {
	return session.outcomes.flatMap((o) => (o.kind === 'answered' ? [o.exerciseId] : []));
}

export function completedSteps(session: StudySession): number {
	return session.outcomes.filter((o) => o.kind !== 'skipped').length;
}

/** Las explicaciones no son preguntas: no cuentan en «Pregunta N de T». */
const isQuestion = (step: PlannedStep) => step.kind !== 'explanation';

/**
 * Preguntas respondidas y total real de la sesión (ux.md → «Comportamiento»): si un paso se
 * saltea por falta de ejercicios, el total se ajusta.
 */
export function questionProgress(session: StudySession): { done: number; total: number } {
	const asked = session.outcomes.filter((o) => isQuestion(o.step));
	const skipped = asked.filter((o) => o.kind === 'skipped').length;
	return {
		done: asked.length - skipped,
		total: session.plan.steps.filter(isQuestion).length - skipped
	};
}

export function touchedObjectives(session: StudySession): ObjectiveId[] {
	return [...new Set(session.outcomes.map((o) => o.step.objectiveId))];
}
