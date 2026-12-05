import { describe, expect, it } from 'vitest';
import {
	type ContentSource,
	makeContentLibrary,
	makeGetObjective,
	type PublishedTerritory
} from '#lib/modules/knowledge';
import type { TerritoryId } from '#lib/shared/kernel/ids';
import { err, ok } from '#lib/shared/kernel/result';
import { makeKnowledgeExerciseSource } from '../../infrastructure/knowledge-exercise-source';
import { oid } from '../fixtures';
import { describeExerciseSourceContract, type ScenarioObjective } from './exercise-source.contract';

function territoryFrom(objectives: ScenarioObjective[]): PublishedTerritory {
	return {
		id: 'trigonometria' as TerritoryId,
		title: 'Trigonometría',
		summary: 'Resumen.',
		category: 'matematica',
		version: 1,
		status: 'published',
		concepts: [
			{
				id: 'seno',
				title: 'Seno',
				summary: 'Resumen.',
				whyItMatters: 'Importa.',
				explanations: { intuition: 'a', analogy: 'b', example: 'c', formal: 'd', limits: 'e' }
			}
		],
		objectives: objectives.map(({ id, checklist }) => ({
			id,
			conceptId: 'seno',
			statement: 'Objetivo.',
			level: 'understand' as const,
			...(checklist ? { explainChecklist: checklist } : {})
		})),
		prerequisites: [],
		relations: [],
		misconceptions: objectives.flatMap((o) => o.misconceptions),
		// Los tipos de practice usan arreglos de solo lectura; el contenido es el mismo.
		exercises: objectives.flatMap((o) => o.exercises) as unknown as PublishedTerritory['exercises'],
		sources: []
	};
}

function sourceOf(territory: PublishedTerritory): ContentSource {
	return {
		getCatalog: async () =>
			ok(
				[{ ...territory, file: 'territories/trigonometria.json' }].map(
					({ id, title, summary, version, status, file }) => ({
						id,
						title,
						summary,
						version,
						status,
						file
					})
				)
			),
		getTerritory: async (id) => (id === territory.id ? ok(territory) : err('not-found'))
	};
}

const make = (objectives: ScenarioObjective[]) => {
	const library = makeContentLibrary({
		source: sourceOf(territoryFrom(objectives)),
		visibleStatuses: ['published']
	});
	return makeKnowledgeExerciseSource({ getObjective: makeGetObjective({ library }) });
};

describeExerciseSourceContract('KnowledgeExerciseSource', make);

describe('KnowledgeExerciseSource', () => {
	it('informa unavailable si el contenido no se puede leer', async () => {
		const library = makeContentLibrary({
			source: {
				getCatalog: async () => err('unavailable'),
				getTerritory: async () => err('invalid')
			},
			visibleStatuses: ['published']
		});
		const source = makeKnowledgeExerciseSource({ getObjective: makeGetObjective({ library }) });
		expect(await source.forObjective(oid('calcular-cateto'))).toEqual({
			ok: false,
			error: 'unavailable'
		});
	});
});
