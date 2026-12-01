import { describe, expect, it } from 'vitest';
import { parseObjectiveRef } from '../../domain/objective-ref';
import { pathTo, requiredGraph, unlockedObjectives } from '../../domain/prerequisite-graph';
import { oid, sampleTerritory, tid } from '../fixtures';

const ids = (objectives: { id: string }[]) => objectives.map((o) => o.id);
const solid = (...list: string[]) => new Set(list.map(oid));
const NO_OTHER_TERRITORIES = new Set([tid('aritmetica')]);

describe('parseObjectiveRef', () => {
	it('separa territorio e id en una referencia calificada', () => {
		expect(parseObjectiveRef(oid('algebra:despejar'))).toEqual({
			territoryId: 'algebra',
			objectiveId: 'despejar'
		});
	});

	it('deja sin territorio una referencia local', () => {
		expect(parseObjectiveRef(oid('sumar'))).toEqual({ objectiveId: 'sumar' });
	});
});

describe('unlockedObjectives', () => {
	it('ignora prerrequisitos de territorios que no están en el catálogo', () => {
		const unlocked = unlockedObjectives(sampleTerritory(), solid(), NO_OTHER_TERRITORIES);
		expect(ids(unlocked)).toContain('sumar');
	});

	it('exige el prerrequisito externo si su territorio está en el catálogo', () => {
		const known = new Set([tid('aritmetica'), tid('externo')]);
		expect(ids(unlockedObjectives(sampleTerritory(), solid(), known))).not.toContain('sumar');
		expect(ids(unlockedObjectives(sampleTerritory(), solid('base'), known))).toContain('sumar');
	});

	it('desbloquea un objetivo cuando todos sus prerrequisitos obligatorios están en solid', () => {
		const before = unlockedObjectives(sampleTerritory(), solid(), NO_OTHER_TERRITORIES);
		expect(ids(before)).not.toContain('multiplicar');
		const after = unlockedObjectives(sampleTerritory(), solid('sumar'), NO_OTHER_TERRITORIES);
		expect(ids(after)).toContain('multiplicar');
	});

	it('no exige los prerrequisitos recomendados', () => {
		const unlocked = unlockedObjectives(
			sampleTerritory(),
			solid('multiplicar'),
			NO_OTHER_TERRITORIES
		);
		expect(ids(unlocked)).toContain('potenciar');
	});

	it('no devuelve objetivos deprecated ni los exige como prerrequisito', () => {
		const unlocked = ids(unlockedObjectives(sampleTerritory(), solid(), NO_OTHER_TERRITORIES));
		expect(unlocked).not.toContain('viejo');
		expect(unlocked).toContain('restar');
	});

	it('mantiene el orden en que el territorio declara los objetivos', () => {
		const all = solid('sumar', 'multiplicar');
		expect(ids(unlockedObjectives(sampleTerritory(), all, NO_OTHER_TERRITORIES))).toEqual([
			'sumar',
			'multiplicar',
			'potenciar',
			'restar'
		]);
	});
});

describe('pathTo', () => {
	it('devuelve los prerrequisitos obligatorios en orden topológico y termina en el objetivo', () => {
		expect(ids(pathTo(sampleTerritory(), oid('potenciar')) ?? [])).toEqual([
			'sumar',
			'multiplicar',
			'potenciar'
		]);
	});

	it('pone cada prerrequisito antes de todo lo que depende de él en un grafo con rombos', () => {
		const territory = sampleTerritory({
			prerequisites: [
				{ from: oid('restar'), to: oid('multiplicar'), strength: 'required', reason: 'r' },
				{ from: oid('sumar'), to: oid('multiplicar'), strength: 'required', reason: 'r' },
				{ from: oid('sumar'), to: oid('restar'), strength: 'required', reason: 'r' },
				{ from: oid('multiplicar'), to: oid('potenciar'), strength: 'required', reason: 'r' }
			]
		});
		expect(ids(pathTo(territory, oid('potenciar')) ?? [])).toEqual([
			'sumar',
			'restar',
			'multiplicar',
			'potenciar'
		]);
	});

	it('omite prerrequisitos externos y deprecated', () => {
		expect(ids(pathTo(sampleTerritory(), oid('restar')) ?? [])).toEqual(['restar']);
		expect(ids(pathTo(sampleTerritory(), oid('sumar')) ?? [])).toEqual(['sumar']);
	});

	it('devuelve null si el objetivo no existe en el territorio', () => {
		expect(pathTo(sampleTerritory(), oid('inexistente'))).toBeNull();
	});
});

describe('requiredGraph', () => {
	it('lista los objetivos vigentes y sus prerrequisitos obligatorios internos', () => {
		const graph = requiredGraph(sampleTerritory());
		expect(graph.objectives).toEqual(['sumar', 'multiplicar', 'potenciar', 'restar']);
		// Sin el externo de `sumar`, sin el recomendado de `potenciar` y sin el deprecated de `restar`.
		expect([...graph.requires]).toEqual([
			['multiplicar', ['sumar']],
			['potenciar', ['multiplicar']]
		]);
	});
});
