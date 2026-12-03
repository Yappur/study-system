import { describe, expect, it } from 'vitest';
import { HEX_SIZE } from '../../domain/hex-layout';
import { TIER_HEIGHT, terrainOf, toWorld } from '../../domain/terrain';

describe('terrainOf', () => {
	it('separates a completed zone from a mastered one', () => {
		expect(terrainOf({ state: 'conquered', mastered: false })).toBe('completed');
		expect(terrainOf({ state: 'conquered', mastered: true })).toBe('mastered');
	});

	it('maps the other states one to one', () => {
		expect(terrainOf({ state: 'fog', mastered: false })).toBe('unexplored');
		expect(terrainOf({ state: 'open', mastered: false })).toBe('unlocked');
		expect(terrainOf({ state: 'progress', mastered: false })).toBe('progress');
		expect(terrainOf({ state: 'eroding', mastered: false })).toBe('eroding');
	});

	it('never shows an eroding zone as mastered', () => {
		expect(terrainOf({ state: 'eroding', mastered: true })).toBe('eroding');
	});
});

describe('toWorld', () => {
	it('uses the hexagon radius as the unit and the tier as the height', () => {
		expect(toWorld({ x: HEX_SIZE * 2, y: HEX_SIZE, tier: 3 })).toEqual({
			x: 2,
			z: 1,
			height: TIER_HEIGHT[3]
		});
	});

	it('makes higher tiers taller', () => {
		expect(TIER_HEIGHT[1]).toBeLessThan(TIER_HEIGHT[2]);
		expect(TIER_HEIGHT[3]).toBeLessThan(TIER_HEIGHT[4]);
	});
});
