import { parseNumber } from '../parse-number';
import type { Checker } from './checker';

export const numericChecker: Checker<'numeric'> = ({ exercise, variant }, answer) => {
	if (!variant) throw new Error(`El ejercicio numérico ${exercise.id} se presentó sin variante.`);
	const value = parseNumber(answer.value);
	if (value === null) return { correct: false };

	const close = (expected: number) => withinTolerance(value, expected, exercise.tolerance);
	if (close(variant.answer)) return { correct: true };
	const typical = variant.wrongAnswers.find((wrong) => close(wrong.answer));
	return typical
		? { correct: false, misconceptionId: typical.misconceptionId }
		: { correct: false };
};

/** Error relativo; si lo esperado es 0 el relativo no está definido y se usa el absoluto. */
function withinTolerance(value: number, expected: number, tolerance: number): boolean {
	const error = Math.abs(value - expected);
	return expected === 0 ? error <= tolerance : error / Math.abs(expected) <= tolerance;
}
