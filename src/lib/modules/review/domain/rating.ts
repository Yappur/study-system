// Calificación FSRS de una respuesta (data-model.md → «Mapeo de respuestas a calificación FSRS»).
// El dominio no conoce ts-fsrs: estos nombres los traduce el adaptador del Scheduler.

export type Rating = 'again' | 'hard' | 'good' | 'easy';

/** Lo que review necesita de una respuesta. Coincide con el payload de ExerciseAnswered. */
export interface GradableAnswer {
	context: 'pretest' | 'practice' | 'review' | 'challenge' | 'diagnostic';
	correct: boolean;
	hintsUsed: number;
	confidence: 1 | 2 | 3;
	selfGraded?: true;
}

/**
 * Contextos que alimentan la tarjeta del objetivo (modules.md). El sondeo es previo a estudiar
 * y el desafío mixto mide interleaving: ninguno es evidencia de memoria a reforzar.
 */
const SCHEDULING_CONTEXTS: ReadonlySet<GradableAnswer['context']> = new Set(['practice', 'review']);

/**
 * Confianza mínima de un acierto del diagnóstico. Repite `DIAGNOSTIC_MIN_CONFIDENCE` de progress
 * (el dominio no importa módulos); un test verifica que coincidan.
 */
export const DIAGNOSTIC_MIN_CONFIDENCE = 2;

/** null si la respuesta no alimenta la tarjeta. */
export function ratingFor(answer: GradableAnswer): Rating | null {
	// Un acierto del diagnóstico se agenda pronto (`hard`, intervalo corto) para que un repaso
	// confirme lo que el diagnóstico supuso. Los errores no crean tarjeta: se enseñan desde cero.
	if (answer.context === 'diagnostic') {
		const pass =
			answer.correct && answer.hintsUsed === 0 && answer.confidence >= DIAGNOSTIC_MIN_CONFIDENCE;
		return pass ? 'hard' : null;
	}
	if (!SCHEDULING_CONTEXTS.has(answer.context)) return null;
	if (!answer.correct) return 'again';
	if (answer.hintsUsed > 0) return 'hard';
	// Una tarjeta nunca es `easy`: la corrigió el propio usuario.
	return answer.confidence === 3 && !answer.selfGraded ? 'easy' : 'good';
}
