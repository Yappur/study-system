import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { TerritorySchema } from '../../domain/territory.schema';

function minimal() {
	return {
		id: 'ejemplo',
		title: 'Ejemplo',
		summary: 'Resumen.',
		category: 'matematica',
		version: 1,
		status: 'draft',
		concepts: [
			{
				id: 'concepto',
				title: 'Concepto',
				summary: 'Resumen.',
				whyItMatters: 'Importa.',
				explanations: { intuition: 'a', analogy: 'b', example: 'c', formal: 'd', limits: 'e' }
			}
		],
		objectives: [
			{ id: 'objetivo', conceptId: 'concepto', statement: 'Hace algo.', level: 'apply' }
		],
		prerequisites: [] as unknown[],
		relations: [],
		misconceptions: [],
		exercises: [
			{
				id: 'ejercicio',
				objectiveId: 'objetivo',
				type: 'explain',
				contexts: ['practice'],
				prompt: 'Explicá.',
				hints: ['Pista.']
			}
		],
		sources: []
	};
}

const parses = (data: unknown) => v.safeParse(TerritorySchema, data).success;

describe('TerritorySchema', () => {
	it('acepta un territorio mínimo', () => {
		expect(parses(minimal())).toBe(true);
	});

	it('exige ids en kebab-case sin tildes', () => {
		expect(parses({ ...minimal(), id: 'Ejemplo' })).toBe(false);
		expect(parses({ ...minimal(), id: 'ejemplo-básico' })).toBe(false);
		expect(parses({ ...minimal(), id: 'ejemplo_basico' })).toBe(false);
	});

	it('rechaza campos desconocidos para atrapar errores de tipeo', () => {
		expect(parses({ ...minimal(), sumary: 'typo' })).toBe(false);
	});

	it('rechaza tipos de ejercicio desconocidos', () => {
		const data = minimal();
		data.exercises[0]!.type = 'essay';
		expect(parses(data)).toBe(false);
	});

	it('permite que un prerrequisito venga de otro territorio, pero no que apunte a otro', () => {
		const from = minimal();
		from.prerequisites = [
			{ from: 'algebra-base:despejar', to: 'objetivo', strength: 'required', reason: 'x' }
		];
		const to = minimal();
		to.prerequisites = [
			{ from: 'objetivo', to: 'algebra-base:despejar', strength: 'required', reason: 'x' }
		];

		expect(parses(from)).toBe(true);
		expect(parses(to)).toBe(false);
	});

	it('exige al menos un contexto por ejercicio', () => {
		const data = minimal();
		data.exercises[0]!.contexts = [];
		expect(parses(data)).toBe(false);
	});
});
