import type { ContentError, ObjectiveDetails } from '#lib/modules/knowledge';
import type { ExerciseContext, ExerciseType, PracticeItem } from '#lib/modules/practice';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import { currentStep, type StudySession, seenExercises } from '../domain/session';
import type { PlannedStep } from '../domain/session-plan';
import type { GetObjective, PickExercise } from './study-deps';

export interface PrepareStepDeps {
	getObjective: GetObjective;
	pickExercise: PickExercise;
}

export type PreparedStep =
	| { kind: 'explanation'; step: PlannedStep; details: ObjectiveDetails }
	| { kind: 'exercise'; step: PlannedStep; details: ObjectiveDetails; item: PracticeItem }
	/** No hay ejercicio apto: la sesión lo saltea. */
	| { kind: 'skip'; step: PlannedStep };

/** La explicación libre tiene su propio paso: en el resto de los pasos no aparece. */
const ANSWERABLE: readonly ExerciseType[] = ['single_choice', 'numeric', 'short_text', 'ordering'];
/** Las tarjetas solo se ofrecen al practicar y al repasar: ni sondeo ni desafío mixto. */
const WITH_FLASHCARDS: readonly ExerciseType[] = [...ANSWERABLE, 'flashcard'];

/**
 * Contextos que se prueban en orden. Si un objetivo no tiene ejercicios de desafío se usa uno de
 * repaso o de práctica: se registra igual como `challenge`, que no alimenta FSRS.
 */
const CONTEXT_FALLBACKS: Record<ExerciseContext, readonly ExerciseContext[]> = {
	pretest: ['pretest'],
	practice: ['practice'],
	review: ['review', 'practice'],
	challenge: ['challenge', 'review', 'practice']
};

export function makePrepareStep({ getObjective, pickExercise }: PrepareStepDeps) {
	return async function prepareStep(
		session: StudySession
	): Promise<Result<PreparedStep, ContentError | 'finished'>> {
		const step = currentStep(session);
		if (!step) return err('finished');

		const details = await getObjective(step.objectiveId);
		if (!details.ok) {
			// Un objetivo que ya no está en el contenido visible no frena la sesión.
			return details.error === 'not-found' ? ok({ kind: 'skip', step }) : details;
		}
		if (step.kind === 'explanation')
			return ok({ kind: 'explanation', step, details: details.value });

		const [contexts, types] =
			step.kind === 'self-explanation'
				? [['practice', 'review'] as const, ['explain'] as const]
				: [
						CONTEXT_FALLBACKS[step.context],
						step.context === 'practice' || step.context === 'review' ? WITH_FLASHCARDS : ANSWERABLE
					];
		const exclude = seenExercises(session);
		for (const context of contexts) {
			const picked = await pickExercise(step.objectiveId, { context, exclude, types });
			// Ninguna pregunta se repite en la sesión, ni con otra variante (ux.md → «Comportamiento»):
			// si ya se usaron todas, se prueba el contexto siguiente y, si no, el paso se saltea.
			const repeated = picked.ok && exclude.includes(picked.value.exercise.id);
			if (picked.ok && !repeated) {
				return ok({ kind: 'exercise', step, details: details.value, item: picked.value });
			}
			if (!picked.ok && picked.error === 'unavailable') return err('unavailable');
		}
		return ok({ kind: 'skip', step });
	};
}
