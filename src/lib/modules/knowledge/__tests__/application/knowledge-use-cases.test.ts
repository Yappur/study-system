import { describe, expect, it } from 'vitest';
import { err } from '#lib/shared/kernel/result';
import { makeContentLibrary, type TerritoryStatus } from '../../application/content-library';
import { makeGetNeighborhood } from '../../application/get-neighborhood.use-case';
import { makeGetObjective } from '../../application/get-objective.use-case';
import { makeGetPathTo } from '../../application/get-path-to.use-case';
import { makeGetTerritory } from '../../application/get-territory.use-case';
import { makeGetUnlockedObjectives } from '../../application/get-unlocked-objectives.use-case';
import { makeListTerritories } from '../../application/list-territories.use-case';
import type { ContentSource } from '../../application/ports/content-source.port';
import type { PublishedTerritory } from '../../domain/published-territory';
import { makeMemoryContentSource } from '../../infrastructure/memory-content-source';
import { concept, objective, oid, sampleTerritory, tid } from '../fixtures';

const draft: PublishedTerritory = sampleTerritory({
	id: tid('borrador'),
	status: 'draft',
	concepts: [concept('nuevo')],
	objectives: [objective('aprender-nuevo', 'nuevo')],
	prerequisites: []
});

function setup(
	visibleStatuses: TerritoryStatus[] = ['published'],
	source: ContentSource = makeMemoryContentSource([sampleTerritory(), draft])
) {
	const library = makeContentLibrary({ source, visibleStatuses });
	return {
		listTerritories: makeListTerritories({ library }),
		getTerritory: makeGetTerritory({ library }),
		getObjective: makeGetObjective({ library }),
		getUnlockedObjectives: makeGetUnlockedObjectives({ library }),
		getPathTo: makeGetPathTo({ library }),
		getNeighborhood: makeGetNeighborhood({ library })
	};
}

/** Fuente que cuenta lecturas y puede fallar las primeras veces. */
function countingSource(failures = 0) {
	const inner = makeMemoryContentSource([sampleTerritory()]);
	const calls = { catalog: 0, territory: 0 };
	let pending = failures;
	const source: ContentSource = {
		async getCatalog() {
			calls.catalog++;
			if (pending > 0) {
				pending--;
				return err('unavailable');
			}
			return inner.getCatalog();
		},
		async getTerritory(id) {
			calls.territory++;
			return inner.getTerritory(id);
		}
	};
	return { source, calls };
}

describe('listTerritories y getTerritory', () => {
	it('solo muestran los territorios con estado visible', async () => {
		const { listTerritories, getTerritory } = setup(['published']);
		const list = await listTerritories();
		expect(list.ok && list.value.map((e) => e.id)).toEqual(['aritmetica']);
		expect(await getTerritory(tid('borrador'))).toEqual({ ok: false, error: 'not-found' });
	});

	it('en desarrollo pueden mostrar también los borradores', async () => {
		const list = await setup(['draft', 'reviewed', 'published']).listTerritories();
		expect(list.ok && list.value.map((e) => e.id)).toEqual(['aritmetica', 'borrador']);
	});

	it('leen cada territorio una sola vez', async () => {
		const { source, calls } = countingSource();
		const { getTerritory, getPathTo } = setup(['published'], source);
		await getTerritory(tid('aritmetica'));
		await getPathTo(oid('potenciar'));
		await getTerritory(tid('aritmetica'));
		expect(calls).toEqual({ catalog: 1, territory: 1 });
	});

	it('reintentan si la lectura anterior falló', async () => {
		const { source, calls } = countingSource(1);
		const { listTerritories } = setup(['published'], source);
		expect((await listTerritories()).ok).toBe(false);
		expect((await listTerritories()).ok).toBe(true);
		expect(calls.catalog).toBe(2);
	});
});

describe('getObjective', () => {
	it('encuentra el objetivo en el catálogo con su concepto, ejercicios y errores típicos', async () => {
		const result = await setup().getObjective(oid('multiplicar'));
		expect(result.ok && result.value.territoryId).toBe('aritmetica');
		expect(result.ok && result.value.concept.id).toBe('producto');
	});

	it('no encuentra objetivos de territorios no visibles', async () => {
		expect(await setup().getObjective(oid('aprender-nuevo'))).toEqual({
			ok: false,
			error: 'not-found'
		});
	});
});

describe('getUnlockedObjectives', () => {
	it('usa el catálogo visible para decidir qué prerrequisitos externos se ignoran', async () => {
		const result = await setup().getUnlockedObjectives(tid('aritmetica'), new Set());
		expect(result.ok && result.value.map((o) => o.id)).toEqual(['sumar', 'restar']);
	});
});

describe('getPathTo', () => {
	it('arma el camino desde el objetivo, sin pedir el territorio', async () => {
		const result = await setup().getPathTo(oid('potenciar'));
		expect(result.ok && result.value.map((o) => o.id)).toEqual([
			'sumar',
			'multiplicar',
			'potenciar'
		]);
	});

	it('informa not-found si el objetivo no existe', async () => {
		expect(await setup().getPathTo(oid('nada'))).toEqual({ ok: false, error: 'not-found' });
	});
});

describe('getNeighborhood', () => {
	it('devuelve el vecindario del concepto', async () => {
		const result = await setup().getNeighborhood(tid('aritmetica'), 'resta', 1);
		expect(result.ok && result.value.concepts.map((c) => c.concept.id)).toEqual(['resta', 'suma']);
	});

	it('informa not-found si el concepto no existe', async () => {
		expect(await setup().getNeighborhood(tid('aritmetica'), 'nada', 1)).toEqual({
			ok: false,
			error: 'not-found'
		});
	});
});
