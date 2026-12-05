import type { ExerciseId, MisconceptionId, ObjectiveId } from '#lib/shared/kernel/ids';

// Forma de los ejercicios tal como los corrige practice. El dominio no puede importar los
// tipos de knowledge, así que se declaran acá con solo lo que hace falta para corregir; el
// adaptador que lee de knowledge garantiza en compilación que ambas formas son compatibles.

export type ExerciseContext = 'pretest' | 'practice' | 'review' | 'challenge';

interface ExerciseBase {
	id: ExerciseId;
	objectiveId: ObjectiveId;
	contexts: readonly ExerciseContext[];
	prompt: string;
	hints: readonly string[];
}

export interface SingleChoiceExercise extends ExerciseBase {
	type: 'single_choice';
	options: readonly { id: string; text: string; misconceptionId?: MisconceptionId | undefined }[];
	correctOptionId: string;
}

/** Variante resuelta en build: la app no evalúa expresiones. */
export interface NumericVariant {
	variantId: string;
	prompt: string;
	hints: readonly string[];
	answer: number;
	wrongAnswers: readonly { answer: number; misconceptionId: MisconceptionId }[];
}

export interface NumericExercise extends ExerciseBase {
	type: 'numeric';
	tolerance: number;
	unit?: string | undefined;
	variants: readonly NumericVariant[];
}

export interface ShortTextExercise extends ExerciseBase {
	type: 'short_text';
	acceptedAnswers: readonly string[];
	/** true = esa diferencia se ignora al comparar. */
	normalize: { case: boolean; accents: boolean; spaces: boolean };
}

export interface OrderingExercise extends ExerciseBase {
	type: 'ordering';
	items: readonly { id: string; text: string }[];
	correctOrder: readonly string[];
}

export interface ExplainExercise extends ExerciseBase {
	type: 'explain';
}

/** Tarjeta: `prompt` es el frente. La respuesta es una autoevaluación. */
export interface FlashcardExercise extends ExerciseBase {
	type: 'flashcard';
	back: string;
}

export type Exercise =
	| SingleChoiceExercise
	| NumericExercise
	| ShortTextExercise
	| OrderingExercise
	| ExplainExercise
	| FlashcardExercise;

export type ExerciseType = Exercise['type'];

export interface Misconception {
	id: MisconceptionId;
	objectiveId: ObjectiveId;
	description: string;
	correction: string;
}

/**
 * Lo que se le presenta al usuario: el ejercicio, la variante elegida si es numérico, la
 * checklist del objetivo si es de explicación y los errores típicos para dar feedback.
 */
export interface PracticeItem {
	exercise: Exercise;
	variant?: NumericVariant;
	checklist?: readonly string[];
	misconceptions: readonly Misconception[];
}
