import { describe, expect, it } from 'vitest';
import { layoutIslandGlyph } from '../../domain/island-glyph';

const zones = [
	{ conceptId: 'root', x: 0, y: 100, state: 'conquered' as const },
	{ conceptId: 'mid', x: 50, y: 50, state: 'progress' as const },
	{ conceptId: 'far', x: 100, y: 0, state: 'fog' as const }
];

describe('layoutIslandGlyph', () => {
	it('draws back to front, so the front hexagons cover the ones behind', () => {
		const { cells } = layoutIslandGlyph(zones);
		expect(cells.map((c) => c.id)).toEqual(['far', 'mid', 'root']);
	});

	it('raises the hexagons that are farther from the roots', () => {
		const { cells } = layoutIslandGlyph(zones);
		const tier = (id: string) => cells.find((c) => c.id === id)?.tier;
		expect(tier('root')).toBe(1);
		expect(tier('far')).toBe(4);
		expect(tier('mid')).toBeGreaterThan(tier('root') ?? 0);
	});

	it('covers only the hexagons under the fog with a cloud', () => {
		const { cells } = layoutIslandGlyph(zones);
		expect(cells.filter((c) => c.cloud).map((c) => c.id)).toEqual(['far']);
	});

	it('returns an empty drawing when there are no zones', () => {
		expect(layoutIslandGlyph([])).toEqual({ cells: [], width: 0, height: 0 });
	});

	it('keeps every point inside the drawing', () => {
		const glyph = layoutIslandGlyph(zones);
		for (const cell of glyph.cells) {
			for (const pair of cell.top.split(' ')) {
				const [x, y] = pair.split(',').map(Number);
				expect(x).toBeGreaterThanOrEqual(-0.1);
				expect(x).toBeLessThanOrEqual(glyph.width + 0.1);
				expect(y).toBeGreaterThanOrEqual(-0.1);
				expect(y).toBeLessThanOrEqual(glyph.height + 0.1);
			}
		}
	});
});
