import type { makeGetObjective } from '#lib/modules/knowledge';
import type { ObjectiveId } from '#lib/shared/kernel/ids';

/** Si el objetivo exige explicación libre aprobada para llegar a `mastered`. */
export type ExplanationRequirement = (objectiveId: ObjectiveId) => Promise<boolean>;

/**
 * Lo decide el contenido: hay explicación que exigir solo si el objetivo tiene checklist.
 * Si el contenido no se puede leer se exige igual: es preferible demorar un `mastered` a
 * otorgarlo sin la evidencia que pide la escalera.
 */
export function explanationRequirementFrom(
	getObjective: ReturnType<typeof makeGetObjective>
): ExplanationRequirement {
	return async (objectiveId) => {
		const details = await getObjective(objectiveId);
		if (!details.ok) return true;
		return (details.value.objective.explainChecklist?.length ?? 0) > 0;
	};
}
