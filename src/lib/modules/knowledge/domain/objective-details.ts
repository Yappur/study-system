import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import type { PublishedExercise, PublishedTerritory } from './published-territory';
import type { Concept, Misconception, Objective } from './territory.schema';

/** Todo lo que hace falta para estudiar un objetivo, sin volver a recorrer el territorio. */
export interface ObjectiveDetails {
	territoryId: TerritoryId;
	objective: Objective;
	concept: Concept;
	exercises: PublishedExercise[];
	misconceptions: Misconception[];
}

export function objectiveDetails(
	territory: PublishedTerritory,
	objectiveId: ObjectiveId
): ObjectiveDetails | null {
	const objective = territory.objectives.find((o) => o.id === objectiveId);
	const concept = territory.concepts.find((c) => c.id === objective?.conceptId);
	if (!objective || !concept) return null;
	return {
		territoryId: territory.id,
		objective,
		concept,
		exercises: territory.exercises.filter((e) => e.objectiveId === objectiveId),
		misconceptions: territory.misconceptions.filter((m) => m.objectiveId === objectiveId)
	};
}
