import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { RandomSource } from '#lib/shared/kernel/random-source';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import type { PracticeItem } from '../domain/exercise';
import { type PickOptions, pickExercise as pickFrom } from '../domain/exercise-picker';
import type { ExerciseSource, ExerciseSourceError } from './ports/exercise-source.port';

export interface PickExerciseDeps {
	exercises: ExerciseSource;
	random: RandomSource;
}

export type PickExerciseError = ExerciseSourceError | 'no-exercise';

export function makePickExercise({ exercises, random }: PickExerciseDeps) {
	return async function pickExercise(
		objectiveId: ObjectiveId,
		options: PickOptions
	): Promise<Result<PracticeItem, PickExerciseError>> {
		const source = await exercises.forObjective(objectiveId);
		if (!source.ok) return source;

		const picked = pickFrom(source.value.exercises, options, random);
		if (!picked) return err('no-exercise');

		const item: PracticeItem = { ...picked, misconceptions: source.value.misconceptions };
		if (picked.exercise.type === 'explain' && source.value.checklist) {
			item.checklist = source.value.checklist;
		}
		return ok(item);
	};
}
