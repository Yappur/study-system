import { describe, expect, it } from 'vitest';
import { publishTerritory, serializePublished } from '../publish-territory';
import { validateCatalog } from '../validate-catalog';
import { source, validTerritory } from './fixtures';

function publishedFixture() {
	const { catalog } = validateCatalog([source(validTerritory())]);
	const territory = catalog.get('fixture');
	if (!territory) throw new Error('el fixture debería validar');
	return publishTerritory(territory);
}

describe('publishTerritory', () => {
	it('reemplaza la expresión de los numéricos por variantes resueltas', () => {
		const numeric = publishedFixture().exercises.find((e) => e.type === 'numeric');

		expect(numeric).toBeDefined();
		expect(numeric).not.toHaveProperty('answer');
		expect(numeric).not.toHaveProperty('params');
		expect(numeric?.type === 'numeric' && numeric.variants).toHaveLength(5);
	});

	it('deja los demás ejercicios tal cual', () => {
		const original = validTerritory().exercises.find((e) => e.id === 'ordenar-pasos');
		const published = publishedFixture().exercises.find((e) => e.id === 'ordenar-pasos');

		expect(published).toEqual(original);
	});

	it('informa el tamaño comprimido para controlar el presupuesto', () => {
		const { json, gzipBytes } = serializePublished(publishedFixture());

		expect(gzipBytes).toBeGreaterThan(0);
		expect(gzipBytes).toBeLessThan(json.length);
	});
});
