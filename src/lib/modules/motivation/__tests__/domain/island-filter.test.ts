import { describe, expect, it } from 'vitest';
import { filterIslands } from '../../domain/island-filter';

const islands = [
	{ title: 'Trigonometría y vectores', summary: 'Ángulos y magnitudes.', category: 'matematica' },
	{ title: 'Python desde cero', summary: 'Variables y funciones.', category: 'programacion' },
	{ title: 'Sin categoría', summary: 'Catálogo guardado antes.' }
];
const titles = (text: string, category: string | null = null) =>
	filterIslands(islands, { text, category }, (island) => island).map((island) => island.title);

describe('filterIslands', () => {
	it('sin texto ni categoría devuelve todas', () => {
		expect(titles('  ')).toHaveLength(3);
	});

	it('busca en título y resumen sin distinguir tildes ni mayúsculas', () => {
		expect(titles('TRIGONOMETRIA')).toEqual(['Trigonometría y vectores']);
		expect(titles('funciones python')).toEqual(['Python desde cero']);
		expect(titles('angulos funciones')).toEqual([]);
	});

	it('combina categoría y texto', () => {
		expect(titles('', 'programacion')).toEqual(['Python desde cero']);
		expect(titles('vectores', 'programacion')).toEqual([]);
	});
});
