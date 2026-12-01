import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import { parseObjectiveRef } from './objective-ref';
import type { PublishedTerritory } from './published-territory';
import type { Objective } from './territory.schema';

type PrerequisiteGraph = Pick<PublishedTerritory, 'id' | 'objectives' | 'prerequisites'>;

/**
 * Objetivos disponibles: todos sus prerrequisitos obligatorios están al menos en `solid`
 * (pedagogy.md, principio 8). Quién está en `solid` lo decide progress: acá llega ya resuelto.
 *
 * Un prerrequisito de un territorio que no está en el catálogo se ignora (el validador solo
 * avisa en ese caso): si bloqueara, el objetivo quedaría cerrado para siempre.
 */
export function unlockedObjectives(
	territory: PrerequisiteGraph,
	solid: ReadonlySet<ObjectiveId>,
	knownTerritories: ReadonlySet<TerritoryId>
): Objective[] {
	const deprecated = deprecatedIds(territory);
	const required = requiredPrerequisites(territory);

	const isSatisfied = (ref: ObjectiveId) => {
		const { territoryId, objectiveId } = parseObjectiveRef(ref);
		const external = territoryId !== undefined && territoryId !== territory.id;
		if (external && !knownTerritories.has(territoryId)) return true;
		// Un objetivo deprecated ya no se puede estudiar: no puede seguir bloqueando a otros.
		if (!external && deprecated.has(objectiveId)) return true;
		return solid.has(objectiveId);
	};

	return territory.objectives.filter(
		(objective) => !objective.deprecated && (required.get(objective.id) ?? []).every(isSatisfied)
	);
}

/**
 * Camino para llegar a un objetivo: sus prerrequisitos obligatorios del mismo territorio (directos
 * e indirectos) en orden topológico, terminando en el objetivo. Omite externos y deprecated.
 */
export function pathTo(territory: PrerequisiteGraph, target: ObjectiveId): Objective[] | null {
	const byId = new Map(territory.objectives.map((objective) => [objective.id, objective]));
	if (!byId.has(target)) return null;

	const required = requiredPrerequisites(territory);
	const path: Objective[] = [];
	const visited = new Set<ObjectiveId>();

	// Recorrido en profundidad en postorden: cada objetivo entra después de todos sus
	// prerrequisitos. El grafo es acíclico (regla 4), así que no hace falta detectar ciclos.
	const visit = (id: ObjectiveId) => {
		if (visited.has(id)) return;
		visited.add(id);
		const objective = byId.get(id);
		if (!objective || objective.deprecated) return;
		for (const ref of required.get(id) ?? []) {
			const { territoryId, objectiveId } = parseObjectiveRef(ref);
			if (territoryId === undefined || territoryId === territory.id) visit(objectiveId);
		}
		path.push(objective);
	};
	visit(target);
	return path;
}

/** Prerrequisitos obligatorios dentro de un territorio, sin externos ni objetivos deprecated. */
export interface RequiredGraph {
	/** Objetivos vigentes, en el orden del territorio. */
	objectives: ObjectiveId[];
	/** Para cada objetivo, sus prerrequisitos obligatorios directos. */
	requires: ReadonlyMap<ObjectiveId, readonly ObjectiveId[]>;
}

export function requiredGraph(territory: PrerequisiteGraph): RequiredGraph {
	const objectives = territory.objectives.filter((o) => !o.deprecated).map((o) => o.id);
	const current = new Set(objectives);
	const requires = new Map<ObjectiveId, ObjectiveId[]>();
	for (const [to, refs] of requiredPrerequisites(territory)) {
		if (!current.has(to)) continue;
		const internal = refs
			.map(parseObjectiveRef)
			.filter((ref) => ref.territoryId === undefined || ref.territoryId === territory.id)
			.map((ref) => ref.objectiveId)
			.filter((id) => current.has(id));
		if (internal.length > 0) requires.set(to, internal);
	}
	return { objectives, requires };
}

function requiredPrerequisites(territory: PrerequisiteGraph): Map<ObjectiveId, ObjectiveId[]> {
	const required = new Map<ObjectiveId, ObjectiveId[]>();
	for (const prerequisite of territory.prerequisites) {
		if (prerequisite.strength !== 'required') continue;
		const list = required.get(prerequisite.to) ?? [];
		list.push(prerequisite.from);
		required.set(prerequisite.to, list);
	}
	return required;
}

function deprecatedIds(territory: PrerequisiteGraph): Set<ObjectiveId> {
	return new Set(territory.objectives.filter((o) => o.deprecated).map((o) => o.id));
}
