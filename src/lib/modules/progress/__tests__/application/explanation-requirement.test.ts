import { describe, expect, it } from 'vitest';
import {
	type ContentSource,
	makeContentLibrary,
	makeGetObjective,
	type PublishedTerritory
} from '#lib/modules/knowledge';
import type { TerritoryId } from '#lib/shared/kernel/ids';
import { err, ok } from '#lib/shared/kernel/result';
import { explanationRequirementFrom } from '../../application/explanation-requirement';
import { oid } from '../fixtures';

const territory: PublishedTerritory = {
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
	objectives: [
		{
			id: oid('explicar-seno'),
			conceptId: 'seno',
			statement: 'Explica.',
			level: 'understand',
			explainChecklist: ['Es una razón.', 'Opuesto sobre hipotenusa.']
		},
		{ id: oid('calcular-cateto'), conceptId: 'seno', statement: 'Calcula.', level: 'apply' }
	],
	prerequisites: [],
	relations: [],
	misconceptions: [],
	exercises: [],
	sources: []
};

function requirement(source: ContentSource) {
	const library = makeContentLibrary({ source, visibleStatuses: ['published'] });
	return explanationRequirementFrom(makeGetObjective({ library }));
}

const available: ContentSource = {
	getCatalog: async () =>
		ok([{ id: territory.id, title: '', summary: '', version: 1, status: 'published', file: 'x' }]),
	getTerritory: async () => ok(territory)
};

describe('explanationRequirementFrom', () => {
	it('exige explicación solo a los objetivos con checklist', async () => {
		const requiresExplanation = requirement(available);
		expect(await requiresExplanation(oid('explicar-seno'))).toBe(true);
		expect(await requiresExplanation(oid('calcular-cateto'))).toBe(false);
	});

	it('la exige si el contenido no se puede leer', async () => {
		const offline = requirement({
			getCatalog: async () => err('unavailable'),
			getTerritory: async () => err('unavailable')
		});
		expect(await offline(oid('calcular-cateto'))).toBe(true);
	});
});
