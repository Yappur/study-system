import { describe, expect, it } from 'vitest';
import type { NumericExercise } from '#lib/modules/knowledge/domain/territory.schema';
import { generateVariants } from '../numeric-variants';
import { withinTolerance } from '../rules/numeric';

function numeric(overrides: Partial<NumericExercise> = {}): NumericExercise {
	return {
		id: 'escalera',
		objectiveId: 'calcular-altura',
		type: 'numeric',
		contexts: ['practice'],
		prompt: 'Escalera de {h} m a {a}°.',
		params: { h: { min: 3, max: 4, step: 0.5 }, a: { values: [30, 60] } },
		answer: 'h * sin(a * pi / 180)',
		tolerance: 0.01,
		variants: 4,
		hints: ['Usá el seno de {a}°.'],
		commonWrongAnswers: [{ answer: 'h * cos(a * pi / 180)', misconceptionId: 'seno-adyacente' }],
		...overrides
	} as NumericExercise;
}

describe('generateVariants', () => {
	it('genera la cantidad pedida de variantes distintas, con enunciado y pistas completos', () => {
		const { variants, errors } = generateVariants(numeric(), 'trigo');

		expect(errors).toEqual([]);
		expect(variants).toHaveLength(4);
		expect(new Set(variants.map((v) => v.prompt)).size).toBe(4);
		for (const v of variants) {
			expect(v.prompt).not.toMatch(/\{\w+\}/);
			expect(v.hints[0]).not.toMatch(/\{\w+\}/);
		}
	});

	it('es determinista: el mismo ejercicio produce siempre las mismas variantes', () => {
		expect(generateVariants(numeric(), 'trigo')).toEqual(generateVariants(numeric(), 'trigo'));
	});

	it('calcula la respuesta y las respuestas erróneas de cada variante', () => {
		const { variants } = generateVariants(
			numeric({ params: { h: { values: [2] }, a: { values: [30] } }, variants: 1 }),
			'trigo'
		);
		const [variant] = variants;

		expect(variant?.variantId).toBe('escalera#1');
		expect(variant?.answer).toBeCloseTo(1, 10);
		expect(variant?.wrongAnswers[0]?.answer).toBeCloseTo(Math.sqrt(3), 10);
	});

	it('redondea los valores de un rango para evitar errores de punto flotante', () => {
		const { variants } = generateVariants(
			numeric({
				params: { h: { min: 0.1, max: 0.3, step: 0.1 }, a: { values: [30] } },
				variants: 3
			}),
			'trigo'
		);
		const heights = variants.map((v) => v.prompt.match(/de ([\d.]+) m/)?.[1]).sort();

		expect(heights).toEqual(['0.1', '0.2', '0.3']);
	});

	it('falla si se piden más variantes que combinaciones posibles', () => {
		const { errors } = generateVariants(numeric({ variants: 7 }), 'trigo');
		expect(errors).toEqual([
			'Se piden 7 variantes pero los parámetros solo permiten 6 combinaciones.'
		]);
	});

	it('falla si la expresión no compila', () => {
		expect(generateVariants(numeric({ answer: 'h *' }), 'trigo').errors).toHaveLength(1);
	});
});

describe('withinTolerance', () => {
	it('usa error relativo', () => {
		expect(withinTolerance(101, 100, 0.01)).toBe(true);
		expect(withinTolerance(102, 100, 0.01)).toBe(false);
	});

	it('usa error absoluto cuando el valor esperado es 0', () => {
		expect(withinTolerance(0.005, 0, 0.01)).toBe(true);
		expect(withinTolerance(0.5, 0, 0.01)).toBe(false);
	});
});
