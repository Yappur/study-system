import { describe, expect, it } from 'vitest';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ExerciseSource } from '../../application/ports/exercise-source.port';
import type { Exercise, Misconception } from '../../domain/exercise';
import { adjacentSide, explain, numeric, oid, singleChoice } from '../fixtures';

export interface ScenarioObjective {
	id: ObjectiveId;
	checklist?: string[];
	exercises: Exercise[];
	misconceptions: Misconception[];
}

/** Dos objetivos: uno con checklist, errores típicos y varios tipos; otro mínimo. */
export const scenario: ScenarioObjective[] = [
	{
		id: oid('calcular-cateto'),
		checklist: ['Es una razón.', 'Opuesto sobre hipotenusa.'],
		exercises: [singleChoice(), numeric(), explain()],
		misconceptions: [adjacentSide]
	},
	{
		id: oid('nombrar-lados'),
		exercises: [
			{
				...singleChoice(),
				id: 'elegir-lado' as Exercise['id'],
				objectiveId: oid('nombrar-lados'),
				options: [
					{ id: 'a', text: 'A' },
					{ id: 'b', text: 'B' }
				],
				correctOptionId: 'a'
			}
		],
		misconceptions: []
	}
];

export function describeExerciseSourceContract(
	name: string,
	make: (objectives: ScenarioObjective[]) => ExerciseSource
) {
	describe(`${name} (contrato ExerciseSource)`, () => {
		it('devuelve los ejercicios y errores típicos del objetivo, con su checklist', async () => {
			const result = await make(scenario).forObjective(oid('calcular-cateto'));
			expect(result).toEqual({
				ok: true,
				value: {
					exercises: scenario[0]!.exercises,
					misconceptions: [adjacentSide],
					checklist: scenario[0]!.checklist
				}
			});
		});

		it('omite la checklist si el objetivo no tiene', async () => {
			const result = await make(scenario).forObjective(oid('nombrar-lados'));
			expect(result.ok && result.value).toEqual({
				exercises: scenario[1]!.exercises,
				misconceptions: []
			});
		});

		it('informa not-found para un objetivo inexistente', async () => {
			expect(await make(scenario).forObjective(oid('nada'))).toEqual({
				ok: false,
				error: 'not-found'
			});
		});
	});
}
