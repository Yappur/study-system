import { describe, expect, it } from 'vitest';
import { fixedClock, systemClock } from '../clock';

describe('fixedClock', () => {
	it('devuelve siempre el mismo instante', () => {
		const clock = fixedClock('2026-12-01T10:00:00.000Z');

		expect(clock.now().toISOString()).toBe('2026-12-01T10:00:00.000Z');
		expect(clock.now().getTime()).toBe(clock.now().getTime());
	});

	it('no se puede alterar mutando el Date devuelto', () => {
		const clock = fixedClock('2026-12-01T10:00:00.000Z');
		clock.now().setFullYear(1999);

		expect(clock.now().getUTCFullYear()).toBe(2026);
	});
});

describe('systemClock', () => {
	it('devuelve la hora actual', () => {
		const before = Date.now();
		const now = systemClock.now().getTime();

		expect(now).toBeGreaterThanOrEqual(before);
		expect(now).toBeLessThanOrEqual(Date.now());
	});
});
