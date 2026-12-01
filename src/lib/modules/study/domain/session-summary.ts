import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { Confidence, StudySession } from './session';

// Resumen final: qué se hizo, cómo se apostó y qué cambió en el dominio de cada objetivo.

export interface ConfidenceTally {
	confidence: Confidence;
	answers: number;
	correct: number;
}

export interface AnswerTally {
	answered: number;
	correct: number;
	/** Errores con confianza 3 en esta sesión. */
	mirages: number;
	byConfidence: ConfidenceTally[];
}

export function tallyAnswers(session: StudySession): AnswerTally {
	const answers = session.outcomes.flatMap((o) => (o.kind === 'answered' ? [o] : []));
	return {
		answered: answers.length,
		correct: answers.filter((a) => a.correct).length,
		mirages: answers.filter((a) => !a.correct && a.confidence === 3).length,
		byConfidence: ([1, 2, 3] as const).map((confidence) => {
			const inBucket = answers.filter((a) => a.confidence === confidence);
			return {
				confidence,
				answers: inBucket.length,
				correct: inBucket.filter((a) => a.correct).length
			};
		})
	};
}

export interface LevelChange<L extends string> {
	objectiveId: ObjectiveId;
	before: L;
	after: L;
}

/** Solo los objetivos cuyo nivel cambió, en el orden en que se tocaron. */
export function levelChanges<L extends string>(
	objectives: readonly ObjectiveId[],
	before: (id: ObjectiveId) => L,
	after: (id: ObjectiveId) => L
): LevelChange<L>[] {
	return objectives
		.map((objectiveId) => ({ objectiveId, before: before(objectiveId), after: after(objectiveId) }))
		.filter((change) => change.before !== change.after);
}
