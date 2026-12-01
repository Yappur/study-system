import { describe, expect, it } from 'vitest';
import { correctAnswerText } from '../../domain/correct-answer';
import type { Exercise, PracticeItem } from '../../domain/exercise';
import { explain, numeric, ordering, shortText, singleChoice } from '../fixtures';

const item = (exercise: Exercise, extra: Partial<PracticeItem> = {}): PracticeItem => ({
	exercise,
	misconceptions: [],
	...extra
});

describe('correctAnswerText', () => {
	it('muestra el texto de la opción correcta', () => {
		expect(correctAnswerText(item(singleChoice()))).toBe('Seno');
	});

	it('muestra el valor de la variante presentada con coma decimal y unidad', () => {
		const exercise = numeric();
		const variant = { ...exercise.variants[0], answer: 2.5 } as PracticeItem['variant'] & object;
		expect(correctAnswerText(item(exercise, { variant }))).toBe('2,5 m');
	});

	it('muestra la primera respuesta aceptada y el orden correcto', () => {
		expect(correctAnswerText(item(shortText()))).toBe('Cateto opuesto');
		expect(correctAnswerText(item(ordering()))).toBe('Identificar lados → Elegir razón → Despejar');
	});

	it('la explicación libre no tiene una respuesta para mostrar', () => {
		expect(correctAnswerText(item(explain()))).toBeNull();
	});
});
