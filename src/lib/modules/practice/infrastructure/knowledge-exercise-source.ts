import type { makeGetObjective } from '#lib/modules/knowledge';
import { err, ok } from '#lib/shared/kernel/result';
import type { ExerciseSource, ObjectiveExercises } from '../application/ports/exercise-source.port';

export interface KnowledgeExerciseSourceDeps {
	getObjective: ReturnType<typeof makeGetObjective>;
}

/**
 * Lee los ejercicios del contenido publicado a través de la API pública de knowledge.
 * Asignar los ejercicios publicados a `ObjectiveExercises` es lo que comprueba, en
 * compilación, que los tipos de practice y los de knowledge siguen siendo compatibles.
 */
export function makeKnowledgeExerciseSource({
	getObjective
}: KnowledgeExerciseSourceDeps): ExerciseSource {
	return {
		async forObjective(objectiveId) {
			const details = await getObjective(objectiveId);
			if (!details.ok) return err(details.error === 'not-found' ? 'not-found' : 'unavailable');

			const { exercises, misconceptions, objective } = details.value;
			const result: ObjectiveExercises = { exercises, misconceptions };
			if (objective.explainChecklist) result.checklist = objective.explainChecklist;
			return ok(result);
		}
	};
}
