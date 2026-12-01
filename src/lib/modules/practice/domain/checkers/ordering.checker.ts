import type { Checker } from './checker';

export const orderingChecker: Checker<'ordering'> = ({ exercise }, answer) => ({
	correct:
		answer.order.length === exercise.correctOrder.length &&
		answer.order.every((id, index) => id === exercise.correctOrder[index])
});
