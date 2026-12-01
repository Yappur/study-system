import { describe, expect, it } from 'vitest';
import { cryptoRandomSource, seededRandomSource, seedFromString } from '../random-source';

function take(n: number, next: () => number): number[] {
	return Array.from({ length: n }, next);
}

describe('seededRandomSource', () => {
	it('repite la misma secuencia con la misma semilla', () => {
		const a = seededRandomSource(42);
		const b = seededRandomSource(42);

		expect(take(5, () => a.next())).toEqual(take(5, () => b.next()));
	});

	it('produce secuencias distintas con semillas distintas', () => {
		const a = seededRandomSource(1);
		const b = seededRandomSource(2);

		expect(take(5, () => a.next())).not.toEqual(take(5, () => b.next()));
	});

	it('devuelve números en [0, 1)', () => {
		const random = seededRandomSource(7);
		for (const n of take(1000, () => random.next())) {
			expect(n).toBeGreaterThanOrEqual(0);
			expect(n).toBeLessThan(1);
		}
	});
});

describe('seedFromString', () => {
	it('da la misma semilla para el mismo texto y otra para otro texto', () => {
		expect(seedFromString('cateto-seno-01')).toBe(seedFromString('cateto-seno-01'));
		expect(seedFromString('cateto-seno-01')).not.toBe(seedFromString('cateto-seno-02'));
	});
});

describe('cryptoRandomSource', () => {
	it('devuelve números en [0, 1)', () => {
		const n = cryptoRandomSource.next();

		expect(n).toBeGreaterThanOrEqual(0);
		expect(n).toBeLessThan(1);
	});
});
