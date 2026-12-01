import { describe, expect, it } from 'vitest';
import { neighborhood } from '../../domain/neighborhood';
import { sampleTerritory } from '../fixtures';

const distances = (territory = sampleTerritory(), conceptId = 'producto', depth = 1) =>
	Object.fromEntries(
		(neighborhood(territory, conceptId, depth)?.concepts ?? []).map((c) => [
			c.concept.id,
			c.distance
		])
	);

describe('neighborhood', () => {
	it('incluye el concepto con distancia 0 y sus vecinos directos con distancia 1', () => {
		expect(distances()).toEqual({ producto: 0, suma: 1, potencia: 1 });
	});

	it('recorre las aristas en ambos sentidos y respeta la profundidad', () => {
		expect(distances(sampleTerritory(), 'producto', 2)).toEqual({
			producto: 0,
			suma: 1,
			potencia: 1,
			resta: 2
		});
	});

	it('con profundidad 0 devuelve solo el concepto', () => {
		expect(distances(sampleTerritory(), 'producto', 0)).toEqual({ producto: 0 });
	});

	it('devuelve los vínculos entre los conceptos incluidos, sin repetir', () => {
		const result = neighborhood(sampleTerritory(), 'suma', 1);
		expect(result?.links).toEqual([
			{ from: 'suma', to: 'resta', kind: 'related_to' },
			{ from: 'suma', to: 'producto', kind: 'prerequisite' },
			{ from: 'producto', to: 'potencia', kind: 'prerequisite' },
			{ from: 'suma', to: 'potencia', kind: 'prerequisite' }
		]);
	});

	it('devuelve null si el concepto no existe', () => {
		expect(neighborhood(sampleTerritory(), 'nada', 1)).toBeNull();
	});
});
