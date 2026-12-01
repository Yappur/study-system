import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../../domain/check-answer';
import type { PracticeItem } from '../../domain/exercise';
import { adjacentSide, explain, numeric, ordering, shortText, singleChoice } from '../fixtures';

const item = (
	exercise: PracticeItem['exercise'],
	extra: Partial<PracticeItem> = {}
): PracticeItem => ({
	exercise,
	misconceptions: [adjacentSide],
	...extra
});

const numericItem = (variant = 0) => {
	const exercise = numeric();
	return item(exercise, { variant: exercise.variants[variant]! });
};

describe('checkAnswer · single_choice', () => {
	it('acierta con la opción correcta', () => {
		expect(checkAnswer(item(singleChoice()), { type: 'single_choice', optionId: 'seno' })).toEqual({
			correct: true,
			feedback: { kind: 'correct' }
		});
	});

	it('diagnostica el error típico del distractor elegido', () => {
		expect(
			checkAnswer(item(singleChoice()), { type: 'single_choice', optionId: 'coseno' })
		).toEqual({
			correct: false,
			misconceptionId: 'seno-adyacente',
			feedback: { kind: 'misconception', misconception: adjacentSide }
		});
	});

	it('marca incorrecto sin diagnóstico si el distractor no tiene error típico', () => {
		expect(checkAnswer(item(singleChoice()), { type: 'single_choice', optionId: 'otra' })).toEqual({
			correct: false,
			feedback: { kind: 'incorrect' }
		});
	});
});

describe('checkAnswer · numeric', () => {
	it('acepta una respuesta dentro de la tolerancia relativa', () => {
		expect(checkAnswer(numericItem(), { type: 'numeric', value: '2.019' }).correct).toBe(true);
		expect(checkAnswer(numericItem(), { type: 'numeric', value: '2.03' }).correct).toBe(false);
	});

	it('acepta coma decimal y espacios alrededor', () => {
		expect(checkAnswer(numericItem(), { type: 'numeric', value: ' 2,0 ' }).correct).toBe(true);
	});

	it('corrige contra la variante presentada, no contra otra', () => {
		expect(checkAnswer(numericItem(1), { type: 'numeric', value: '3' }).correct).toBe(true);
		expect(checkAnswer(numericItem(1), { type: 'numeric', value: '2' }).correct).toBe(false);
	});

	it('reconoce una respuesta incorrecta típica con la misma tolerancia', () => {
		const result = checkAnswer(numericItem(), { type: 'numeric', value: '3,46' });
		expect(result).toMatchObject({ correct: false, misconceptionId: 'seno-adyacente' });
	});

	it('usa tolerancia absoluta cuando la respuesta esperada es cero', () => {
		const exercise = numeric();
		const zero = { ...exercise.variants[0]!, answer: 0, wrongAnswers: [] };
		const zeroItem = item(exercise, { variant: zero });
		expect(checkAnswer(zeroItem, { type: 'numeric', value: '0.005' }).correct).toBe(true);
		expect(checkAnswer(zeroItem, { type: 'numeric', value: '0.02' }).correct).toBe(false);
	});

	it('marca incorrecto un texto que no es un número', () => {
		expect(checkAnswer(numericItem(), { type: 'numeric', value: 'dos' })).toEqual({
			correct: false,
			feedback: { kind: 'incorrect' }
		});
	});

	it('falla como error de programación si falta la variante', () => {
		expect(() => checkAnswer(item(numeric()), { type: 'numeric', value: '2' })).toThrow();
	});
});

describe('checkAnswer · short_text', () => {
	it('ignora mayúsculas, tildes y espacios cuando así se configura', () => {
		const answer = { type: 'short_text', text: '  CATETOÓPUESTO ' } as const;
		expect(checkAnswer(item(shortText()), answer).correct).toBe(true);
	});

	it('respeta las diferencias que no se piden ignorar', () => {
		const strict = shortText({ case: false, accents: false, spaces: false });
		expect(checkAnswer(item(strict), { type: 'short_text', text: 'opuesto' }).correct).toBe(true);
		expect(checkAnswer(item(strict), { type: 'short_text', text: 'Opuesto' }).correct).toBe(false);
		expect(checkAnswer(item(strict), { type: 'short_text', text: 'opuésto' }).correct).toBe(false);
		expect(checkAnswer(item(strict), { type: 'short_text', text: 'Cateto  opuesto' }).correct).toBe(
			false
		);
	});

	it('siempre recorta los espacios de los extremos', () => {
		const strict = shortText({ case: false, accents: false, spaces: false });
		expect(checkAnswer(item(strict), { type: 'short_text', text: ' opuesto ' }).correct).toBe(true);
	});
});

describe('checkAnswer · ordering', () => {
	it('acierta solo con el orden exacto', () => {
		const right = { type: 'ordering', order: ['identificar', 'elegir', 'despejar'] } as const;
		const wrong = { type: 'ordering', order: ['elegir', 'identificar', 'despejar'] } as const;
		expect(checkAnswer(item(ordering()), right).correct).toBe(true);
		expect(checkAnswer(item(ordering()), wrong).correct).toBe(false);
	});

	it('no acepta un orden incompleto', () => {
		const partial = { type: 'ordering', order: ['identificar', 'elegir'] } as const;
		expect(checkAnswer(item(ordering()), partial).correct).toBe(false);
	});
});

describe('checkAnswer · explain', () => {
	const checklist = ['Es una razón.', 'Opuesto sobre hipotenusa.', 'Depende del ángulo.'];

	it('aprueba cuando se marcaron todos los ítems de la checklist', () => {
		const explainItem = item(explain(), { checklist });
		expect(checkAnswer(explainItem, { type: 'explain', checkedItems: 3 }).correct).toBe(true);
		expect(checkAnswer(explainItem, { type: 'explain', checkedItems: 2 }).correct).toBe(false);
	});

	it('falla como error de programación si el objetivo no tiene checklist', () => {
		expect(() => checkAnswer(item(explain()), { type: 'explain', checkedItems: 0 })).toThrow();
	});
});

describe('checkAnswer · consistencia', () => {
	it('falla como error de programación si la respuesta es de otro tipo que el ejercicio', () => {
		expect(() => checkAnswer(item(singleChoice()), { type: 'numeric', value: '1' })).toThrow();
	});
});
