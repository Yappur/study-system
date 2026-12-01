// Calificación FSRS de una respuesta (data-model.md → «Mapeo de respuestas a calificación FSRS»).
// El dominio no conoce ts-fsrs: estos nombres los traduce el adaptador del Scheduler.

export type Rating = 'again' | 'hard' | 'good' | 'easy';

/** Lo que review necesita de una respuesta. Coincide con el payload de ExerciseAnswered. */
export interface GradableAnswer {
	context: 'pretest' | 'practice' | 'review' | 'challenge';
	correct: boolean;
	hintsUsed: number;
	confidence: 1 | 2 | 3;
}

/**
 * Contextos que alimentan la tarjeta del objetivo (modules.md). El sondeo es previo a estudiar
 * y el desafío mixto mide interleaving: ninguno es evidencia de memoria a reforzar.
 */
const SCHEDULING_CONTEXTS: ReadonlySet<GradableAnswer['context']> = new Set(['practice', 'review']);

/** null si la respuesta no alimenta la tarjeta. */
export function ratingFor(answer: GradableAnswer): Rating | null {
	if (!SCHEDULING_CONTEXTS.has(answer.context)) return null;
	if (!answer.correct) return 'again';
	if (answer.hintsUsed > 0) return 'hard';
	return answer.confidence === 3 ? 'easy' : 'good';
}
