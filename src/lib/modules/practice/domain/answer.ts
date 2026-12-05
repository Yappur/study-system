import type { MisconceptionId } from '#lib/shared/kernel/ids';
import type { ExerciseType, Misconception } from './exercise';

export type Answer =
	| { type: 'single_choice'; optionId: string }
	/** El texto tal como lo escribió el usuario: el corrector lo interpreta. */
	| { type: 'numeric'; value: string }
	| { type: 'short_text'; text: string }
	| { type: 'ordering'; order: readonly string[] }
	| { type: 'explain'; checkedItems: number }
	/** Autoevaluada: el usuario dice si la sabía. */
	| { type: 'flashcard'; knew: boolean };

export type AnswerOf<T extends ExerciseType> = Extract<Answer, { type: T }>;

/** Lo que decide un corrector. */
export interface Verdict {
	correct: boolean;
	misconceptionId?: MisconceptionId;
}

export type Feedback =
	| { kind: 'correct' }
	/** Se reconoció el error típico: la UI muestra su corrección. */
	| { kind: 'misconception'; misconception: Misconception }
	| { kind: 'incorrect' };

export interface CheckResult extends Verdict {
	feedback: Feedback;
}
