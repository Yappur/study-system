import type { Checker } from './checker';

export const singleChoiceChecker: Checker<'single_choice'> = ({ exercise }, answer) => {
	if (answer.optionId === exercise.correctOptionId) return { correct: true };
	const chosen = exercise.options.find((option) => option.id === answer.optionId);
	return chosen?.misconceptionId
		? { correct: false, misconceptionId: chosen.misconceptionId }
		: { correct: false };
};
