import { describe, expect, it } from 'vitest';
import { seededRandomSource } from '#lib/shared/kernel/random-source';
import { makePickExercise } from '../../application/pick-exercise.use-case';
import { makeMemoryExerciseSource } from '../../infrastructure/memory-exercise-source';
import { adjacentSide, explain, numeric, oid, singleChoice } from '../fixtures';

const checklist = ['Es una razón.', 'Opuesto sobre hipotenusa.'];

function setup() {
	const exercises = makeMemoryExerciseSource(
		new Map([
			[
				oid('calcular-cateto'),
				{
					exercises: [singleChoice(), numeric(), explain()],
					misconceptions: [adjacentSide],
					checklist
				}
			]
		])
	);
	return makePickExercise({ exercises, random: seededRandomSource(1) });
}

describe('pickExercise', () => {
	it('arma el ítem con los errores típicos del objetivo para dar feedback', async () => {
		const result = await setup()(oid('calcular-cateto'), { context: 'review' });
		expect(result.ok && result.value.misconceptions).toEqual([adjacentSide]);
	});

	it('agrega la checklist solo a los ejercicios de explicación', async () => {
		const pickExercise = setup();
		const explainItem = await pickExercise(oid('calcular-cateto'), {
			context: 'practice',
			exclude: [singleChoice().id, numeric().id]
		});
		expect(explainItem.ok && explainItem.value.checklist).toEqual(checklist);

		const other = await pickExercise(oid('calcular-cateto'), { context: 'review' });
		expect(other.ok && other.value.exercise.type).not.toBe('explain');
		expect(other.ok && 'checklist' in other.value).toBe(false);
	});

	it('informa no-exercise si el objetivo no tiene ejercicios para el contexto', async () => {
		expect(await setup()(oid('calcular-cateto'), { context: 'challenge' })).toEqual({
			ok: false,
			error: 'no-exercise'
		});
	});

	it('propaga not-found si el objetivo no existe', async () => {
		expect(await setup()(oid('nada'), { context: 'practice' })).toEqual({
			ok: false,
			error: 'not-found'
		});
	});
});
