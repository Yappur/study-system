// API pública de practice. checkAnswer y getNextHint son funciones puras del dominio: se
// exportan tal cual, sin envolverlas en un caso de uso que no agregaría nada.

export {
	makePickExercise,
	type PickExerciseDeps,
	type PickExerciseError
} from './application/pick-exercise.use-case';
export type {
	ExerciseSource,
	ExerciseSourceError,
	ObjectiveExercises
} from './application/ports/exercise-source.port';
export type { Answer, CheckResult, Feedback } from './domain/answer';
export { checkAnswer } from './domain/check-answer';
export { correctAnswerText } from './domain/correct-answer';
export type {
	Exercise,
	ExerciseContext,
	ExerciseType,
	Misconception,
	NumericVariant,
	OrderingExercise,
	PracticeItem
} from './domain/exercise';
export type { PickOptions } from './domain/exercise-picker';
export { getNextHint } from './domain/hint-ladder';
export { parseNumber } from './domain/parse-number';
export { startingOrder } from './domain/starting-order';
// Componentes pensados para que otros módulos (study) presenten ejercicios.
export { default as ExerciseView } from './ui/ExerciseView.svelte';
export { default as FeedbackPanel } from './ui/FeedbackPanel.svelte';
