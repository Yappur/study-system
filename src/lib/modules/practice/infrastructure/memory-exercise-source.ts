import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { err, ok } from '#lib/shared/kernel/result';
import type { ExerciseSource, ObjectiveExercises } from '../application/ports/exercise-source.port';

/** Ejercicios ya cargados en memoria, por objetivo: para tests y la composición de pruebas. */
export function makeMemoryExerciseSource(
	byObjective: ReadonlyMap<ObjectiveId, ObjectiveExercises>
): ExerciseSource {
	return {
		async forObjective(objectiveId) {
			const found = byObjective.get(objectiveId);
			return found ? ok(found) : err('not-found');
		}
	};
}
