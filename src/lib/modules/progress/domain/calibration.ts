import type { Confidence, ExerciseAnswered } from './journal-event';

/**
 * Tasa de aciertos que «promete» cada nivel de confianza. Con 1 («Estoy adivinando») se espera
 * acertar menos de la mitad; con 3 («Estoy seguro»), casi siempre. La UI muestra esas
 * etiquetas, nunca el número (pedagogy.md, principio 5).
 */
export const EXPECTED_ACCURACY: Readonly<Record<Confidence, number>> = { 1: 0.4, 2: 0.7, 3: 0.95 };

/**
 * Respuestas necesarias para que el puntaje signifique algo. Con menos, una sola respuesta mueve
 * la tasa de un nivel en decenas de puntos y la métrica mostraría ruido como si fuera un dato.
 */
export const MIN_CALIBRATION_ANSWERS = 20;

const CONFIDENCES: readonly Confidence[] = [1, 2, 3];

export interface ConfidenceBucket {
	confidence: Confidence;
	answers: number;
	correct: number;
	/** null si no hubo respuestas con esa confianza. */
	accuracy: number | null;
	expected: number;
}

/** Los conteos por confianza siempre están: son hechos. El puntaje, solo con datos suficientes. */
export type Calibration =
	| {
			status: 'insufficient-data';
			answers: number;
			/** Respuestas que faltan sumar hasta llegar al mínimo. */
			missing: number;
			buckets: ConfidenceBucket[];
	  }
	| {
			status: 'ok';
			answers: number;
			buckets: ConfidenceBucket[];
			/**
			 * 1 − desvío medio entre lo que promete cada confianza y lo que acierta, ponderado por la
			 * cantidad de respuestas (error de calibración esperado). 1 = calibración perfecta. Mide
			 * cuánto sabés lo que sabés, no cuánto sabés: dudar y fallar también está bien calibrado.
			 */
			score: number;
	  };

export function computeCalibration(all: readonly ExerciseAnswered[]): Calibration {
	// En una tarjeta el usuario decide si acertó: no sirve para medir su apuesta.
	const answers = all.filter((a) => !a.payload.selfGraded);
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

	if (answers.length < MIN_CALIBRATION_ANSWERS) {
		return {
			status: 'insufficient-data',
			answers: answers.length,
			missing: MIN_CALIBRATION_ANSWERS - answers.length,
			buckets
		};
	}
	const error = buckets.reduce(
		(sum, b) =>
			b.accuracy === null
				? sum
				: sum + (b.answers / answers.length) * Math.abs(b.accuracy - b.expected),
		0
	);
	return { status: 'ok', answers: answers.length, buckets, score: 1 - error };
}
