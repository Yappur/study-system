import { parseObjectiveRef } from './objective-ref';
import type { PublishedTerritory } from './published-territory';
import type { Concept, Territory } from './territory.schema';

type RelationType = Territory['relations'][number]['type'];

export interface ConceptLink {
	from: string;
	to: string;
	/** `prerequisite`: algún objetivo de `from` es prerrequisito de un objetivo de `to`. */
	kind: RelationType | 'prerequisite';
}

export interface Neighborhood {
	concepts: { concept: Concept; distance: number }[];
	links: ConceptLink[];
}

/**
 * Conceptos a `depth` pasos o menos de `conceptId`. Las relaciones y los prerrequisitos se
 * recorren en ambos sentidos: para ubicarse en el mapa importa la cercanía, no la dirección.
 */
export function neighborhood(
	territory: Pick<
		PublishedTerritory,
		'id' | 'concepts' | 'objectives' | 'prerequisites' | 'relations'
	>,
	conceptId: string,
	depth: number
): Neighborhood | null {
	const concepts = new Map(territory.concepts.map((concept) => [concept.id, concept]));
	if (!concepts.has(conceptId)) return null;

	const links = conceptLinks(territory);
	const adjacent = new Map<string, string[]>();
	for (const { from, to } of links) {
		adjacent.set(from, [...(adjacent.get(from) ?? []), to]);
		adjacent.set(to, [...(adjacent.get(to) ?? []), from]);
	}

	const distance = new Map([[conceptId, 0]]);
	let frontier = [conceptId];
	for (let step = 1; step <= depth && frontier.length > 0; step++) {
		const next: string[] = [];
		for (const id of frontier) {
			for (const neighbor of adjacent.get(id) ?? []) {
				if (distance.has(neighbor)) continue;
				distance.set(neighbor, step);
				next.push(neighbor);
			}
		}
		frontier = next;
	}

	return {
		concepts: [...distance].flatMap(([id, d]) => {
			const concept = concepts.get(id);
			return concept ? [{ concept, distance: d }] : [];
		}),
		links: links.filter(({ from, to }) => distance.has(from) && distance.has(to))
	};
}

function conceptLinks(
	territory: Pick<PublishedTerritory, 'id' | 'objectives' | 'prerequisites' | 'relations'>
): ConceptLink[] {
	const conceptOf = new Map<string, string>(
		territory.objectives.map((objective) => [objective.id, objective.conceptId])
	);
	const links: ConceptLink[] = territory.relations.map(({ from, to, type }) => ({
		from,
		to,
		kind: type
	}));
	const seen = new Set(links.map(({ from, to }) => `${from}>${to}`));

	for (const prerequisite of territory.prerequisites) {
		const { territoryId, objectiveId } = parseObjectiveRef(prerequisite.from);
		if (territoryId !== undefined && territoryId !== territory.id) continue;
		const from = conceptOf.get(objectiveId);
		const to = conceptOf.get(prerequisite.to);
		if (!from || !to || from === to || seen.has(`${from}>${to}`)) continue;
		seen.add(`${from}>${to}`);
		links.push({ from, to, kind: 'prerequisite' });
	}
	return links;
}
