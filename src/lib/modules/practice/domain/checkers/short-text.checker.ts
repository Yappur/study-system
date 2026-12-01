import { normalizeText } from '../normalize-text';
import type { Checker } from './checker';

export const shortTextChecker: Checker<'short_text'> = ({ exercise }, answer) => {
	const given = normalizeText(answer.text, exercise.normalize);
	const correct = exercise.acceptedAnswers.some(
		(accepted) => normalizeText(accepted, exercise.normalize) === given
	);
	return { correct };
};
