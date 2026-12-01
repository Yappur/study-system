import type { Checker } from './checker';

/** Autoevaluación: aprobada solo con todos los ítems de la checklist marcados. */
export const explainChecker: Checker<'explain'> = ({ exercise, checklist }, answer) => {
	if (!checklist?.length) {
		throw new Error(`El ejercicio de explicación ${exercise.id} se presentó sin checklist.`);
	}
	return { correct: answer.checkedItems === checklist.length };
};
