import { describe, expect, it } from 'vitest';
import { coverTarget, startingCover, stepCover } from '../../domain/fog';

describe('coverTarget', () => {
	it('keeps only the blocked zones under the fog', () => {
		expect(coverTarget('fog')).toBe(1);
		for (const state of ['open', 'progress', 'conquered', 'eroding'] as const) {
			expect(coverTarget(state)).toBe(0);
		}
	});
});

describe('stepCover', () => {
	it('lowers the cover little by little when the zone is revealed', () => {
		const first = stepCover(1, 0, 0.1);
		expect(first).toBeLessThan(1);
		expect(first).toBeGreaterThan(0);
		expect(stepCover(first, 0, 0.1)).toBeLessThan(first);
	});

	it('arrives exactly at the target, so the animation can stop', () => {
		let cover = 1;
		for (let i = 0; i < 200 && cover !== 0; i++) cover = stepCover(cover, 0, 1 / 60);
		expect(cover).toBe(0);
	});

	it('does not overshoot with a very long frame', () => {
		expect(stepCover(1, 0, 10)).toBe(0);
	});

	it('stays put when it is already at the target', () => {
		expect(stepCover(1, 1, 0.5)).toBe(1);
	});
});

describe('startingCover', () => {
	it('starts covered a zone that was fogged last time and is open now, so the fog clears in view', () => {
		expect(startingCover('open', 'a', new Set(['a']))).toBe(1);
	});

	it('starts as it is when there is nothing to reveal', () => {
		expect(startingCover('open', 'a', new Set(['b']))).toBe(0);
		expect(startingCover('fog', 'a', new Set())).toBe(1);
		expect(startingCover('conquered', 'a', null)).toBe(0);
	});
});
