import { type Answer, type CheckResult, checkAnswer } from '#lib/modules/practice';
import type { Confidence, SessionId } from '#lib/modules/progress';
import { type StudySession, withOutcome } from '../domain/session';
import type { PreparedStep } from './prepare-step.use-case';
import type { RecordEvent } from './study-deps';

export type StepInput =
	| {
			kind: 'answer';
			answer: Answer;
			confidence: Confidence;
			hintsUsed: number;
			durationMs: number;
	  }
	| { kind: 'read' }
	| { kind: 'self-check'; checkedItems: number }
	| { kind: 'skip' };

export interface SubmittedStep {
	session: StudySession;
	/** Solo en ejercicios con respuesta. */
	check?: CheckResult;
	/** Error con confianza 3: la UI lo destaca (pedagogy.md, principio 5). */
	mirage: boolean;
	/**
	 * Se resuelve cuando el evento quedó en el diario. La corrección no lo espera: el feedback
	 * se muestra al instante (presupuesto ≤ 50 ms) y la UI espera esto antes de avanzar.
	 */
	saved: Promise<void>;
}

export function makeSubmitStep({ record }: { record: RecordEvent }) {
	return function submitStep(
		session: StudySession,
		prepared: PreparedStep,
		input: StepInput
	): SubmittedStep {
		const { step } = prepared;
		const sessionId = session.sessionId as SessionId;

		if (input.kind === 'skip' || prepared.kind === 'skip') {
			return {
				session: withOutcome(session, { kind: 'skipped', step }),
				mirage: false,
				saved: Promise.resolve()
			};
		}

		if (input.kind === 'read') {
			const saved = record({
				type: 'ObjectiveIntroduced',
				payload: { objectiveId: step.objectiveId, via: 'explanation' }
			}).then(() => undefined);
			return { session: withOutcome(session, { kind: 'read', step }), mirage: false, saved };
		}

		if (prepared.kind !== 'exercise') throw new Error('Este paso no admite una respuesta.');
		const { item } = prepared;

		if (input.kind === 'self-check') {
			// La explicación libre se autoevalúa: no lleva apuesta de confianza ni cuenta como
			// acierto de aplicación para `solid`; solo deja constancia de la checklist.
			const totalItems = item.checklist?.length ?? 0;
			const check = checkAnswer(item, { type: 'explain', checkedItems: input.checkedItems });
			const saved = record({
				type: 'ExplanationSelfChecked',
				payload: { objectiveId: step.objectiveId, checkedItems: input.checkedItems, totalItems }
			}).then(() => undefined);
			return {
				session: withOutcome(session, {
					kind: 'self-checked',
					step,
					checkedItems: input.checkedItems,
					totalItems
				}),
				check,
				mirage: false,
				saved
			};
		}

		if (step.kind !== 'exercise') throw new Error('Este paso no admite una respuesta.');
		const check = checkAnswer(item, input.answer);
		const selfGraded = item.exercise.type === 'flashcard' ? ({ selfGraded: true } as const) : {};
		const saved = record({
			type: 'ExerciseAnswered',
			payload: {
				exerciseId: item.exercise.id,
				...(item.variant ? { variantId: item.variant.variantId } : {}),
				objectiveId: step.objectiveId,
				sessionId,
				context: step.context,
				correct: check.correct,
				confidence: input.confidence,
				hintsUsed: input.hintsUsed,
				...(check.misconceptionId ? { misconceptionId: check.misconceptionId } : {}),
				durationMs: input.durationMs,
				...selfGraded
			}
		}).then(() => undefined);

		return {
			session: withOutcome(session, {
				kind: 'answered',
				step,
				exerciseId: item.exercise.id,
				correct: check.correct,
				confidence: input.confidence,
				hintsUsed: input.hintsUsed,
				...selfGraded
			}),
			check,
			mirage: !check.correct && input.confidence === 3,
			saved
		};
	};
}
