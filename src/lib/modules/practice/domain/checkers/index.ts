import type { Answer, Verdict } from '../answer';
import type { ExerciseType, PracticeItem } from '../exercise';
import type { Checker } from './checker';
import { explainChecker } from './explain.checker';
import { flashcardChecker } from './flashcard.checker';
import { numericChecker } from './numeric.checker';
import { orderingChecker } from './ordering.checker';
import { shortTextChecker } from './short-text.checker';
import { singleChoiceChecker } from './single-choice.checker';

// Registro tipo → corrector. Agregar un tipo es agregar un archivo y una línea acá.
const CHECKERS: { [T in ExerciseType]: Checker<T> } = {
	single_choice: singleChoiceChecker,
	numeric: numericChecker,
	short_text: shortTextChecker,
	ordering: orderingChecker,
	explain: explainChecker,
	flashcard: flashcardChecker
};

export function runChecker(item: PracticeItem, answer: Answer): Verdict {
	if (answer.type !== item.exercise.type) {
		throw new Error(
			`Respuesta de tipo ${answer.type} para el ejercicio ${item.exercise.id} de tipo ${item.exercise.type}.`
		);
	}
	// TypeScript no puede relacionar el tipo del ejercicio con el de su corrector a través del
	// mapa; la comprobación de arriba garantiza que coinciden.
	const checker = CHECKERS[item.exercise.type] as unknown as (
		item: PracticeItem,
		answer: Answer
	) => Verdict;
	return checker(item, answer);
}
