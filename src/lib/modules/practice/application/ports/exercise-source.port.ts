import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { Result } from '#lib/shared/kernel/result';
import type { Exercise, Misconception } from '../../domain/exercise';

/** Todo lo que practice necesita de un objetivo para presentar y corregir sus ejercicios. */
export interface ObjectiveExercises {
	exercises: readonly Exercise[];
	misconceptions: readonly Misconception[];
	/** La `explainChecklist` del objetivo, si tiene. */
	checklist?: readonly string[];
}

export type ExerciseSourceError = 'not-found' | 'unavailable';

export interface ExerciseSource {
	forObjective(objectiveId: ObjectiveId): Promise<Result<ObjectiveExercises, ExerciseSourceError>>;
}
