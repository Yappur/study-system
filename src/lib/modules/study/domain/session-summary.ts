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
	/** Repasos vencidos respondidos bien: lo que se «recuperó» del mapa. */
	recovered: number;
	byConfidence: ConfidenceTally[];
}

export function tallyAnswers(session: StudySession): AnswerTally {
	const answers = session.outcomes.flatMap((o) => (o.kind === 'answered' ? [o] : []));
	return {
		answered: answers.length,
		correct: answers.filter((a) => a.correct).length,
		mirages: answers.filter((a) => !a.correct && a.confidence === 3).length,
		recovered: answers.filter((a) => a.correct && a.step.phase === 'claim').length,
		byConfidence: ([1, 2, 3] as const).map((confidence) => {
			// Las tarjetas son autoevaluadas: no entran en la calibración.
			const inBucket = answers.filter((a) => a.confidence === confidence && !a.selfGraded);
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

/** Desde este puntaje la calibración se lee como buena. */
export const CALIBRATED_SCORE = 0.85;

export type CalibrationVerdict = 'pending' | 'calibrated' | 'overconfident' | 'underconfident';

interface CalibrationLike {
	status: 'ok' | 'insufficient-data';
	score?: number;
	buckets: readonly { answers: number; accuracy: number | null; expected: number }[];
}

/**
 * La calibración en palabras (ux.md → «Fin de la expedición»). Si no es buena, dice para qué lado
 * se desvía: se acierta menos de lo que se promete (exceso de confianza) o más.
 */
export function calibrationVerdict(calibration: CalibrationLike): CalibrationVerdict {
	if (calibration.status !== 'ok' || calibration.score === undefined) return 'pending';
	if (calibration.score >= CALIBRATED_SCORE) return 'calibrated';
	const drift = calibration.buckets.reduce(
		(sum, b) => sum + (b.accuracy === null ? 0 : (b.accuracy - b.expected) * b.answers),
		0
	);
	return drift < 0 ? 'overconfident' : 'underconfident';
}
