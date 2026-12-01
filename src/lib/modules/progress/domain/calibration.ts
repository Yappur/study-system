import type { Confidence, ExerciseAnswered } from './journal-event';

/**
 * Tasa de aciertos que «promete» cada nivel de confianza. Con 1 («no estoy seguro») se espera
 * acertar menos de la mitad; con 3 («seguro»), casi siempre.
 */
export const EXPECTED_ACCURACY: Readonly<Record<Confidence, number>> = { 1: 0.4, 2: 0.7, 3: 0.95 };

const CONFIDENCES: readonly Confidence[] = [1, 2, 3];

export interface ConfidenceBucket {
	confidence: Confidence;
	answers: number;
	correct: number;
	/** null si no hubo respuestas con esa confianza. */
	accuracy: number | null;
	expected: number;
}

export interface Calibration {
	answers: number;
	buckets: ConfidenceBucket[];
	/**
	 * 1 − desvío medio entre lo que promete cada confianza y lo que acierta, ponderado por la
	 * cantidad de respuestas (error de calibración esperado). 1 = calibración perfecta. Mide
	 * cuánto sabés lo que sabés, no cuánto sabés: dudar y fallar también está bien calibrado.
	 */
	score: number | null;
}

export function computeCalibration(answers: readonly ExerciseAnswered[]): Calibration {
	const buckets = CONFIDENCES.map((confidence): ConfidenceBucket => {
		const inBucket = answers.filter((a) => a.payload.confidence === confidence);
		const correct = inBucket.filter((a) => a.payload.correct).length;
		return {
			confidence,
			answers: inBucket.length,
			correct,
			accuracy: inBucket.length > 0 ? correct / inBucket.length : null,
			expected: EXPECTED_ACCURACY[confidence]
		};
	});

	if (answers.length === 0) return { answers: 0, buckets, score: null };
	const error = buckets.reduce(
		(sum, b) =>
			b.accuracy === null
				? sum
				: sum + (b.answers / answers.length) * Math.abs(b.accuracy - b.expected),
		0
	);
	return { answers: answers.length, buckets, score: 1 - error };
}
