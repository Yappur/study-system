import { describe, expect, it } from 'vitest';
import type { Clock } from '../clock';
import { fixedClock, systemClock } from '../clock';
import { formatUuidV7, uuidV7Generator } from '../id-generator';
import { cryptoRandomSource, seededRandomSource } from '../random-source';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function clockFrom(times: string[]): Clock {
	let current = '';
	return {
		now() {
			current = times.shift() ?? current;
			return new Date(current);
		}
	};
}

describe('formatUuidV7', () => {
	it('codifica los milisegundos en los primeros 48 bits', () => {
		const ms = Date.parse('2026-12-01T00:00:00.000Z');
		const id = formatUuidV7(ms, 0, new Uint8Array(8));

		expect(Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16)).toBe(ms);
	});

	it('marca la versión 7 y la variante RFC', () => {
		const id = formatUuidV7(0, 0xfff, new Uint8Array(8).fill(0xff));

		expect(id).toMatch(UUID_V7);
	});
});

describe('uuidV7Generator', () => {
	it('genera UUIDv7 válidos', () => {
		const ids = uuidV7Generator(systemClock, cryptoRandomSource);

		for (let i = 0; i < 100; i++) expect(ids.next()).toMatch(UUID_V7);
	});

	it('es determinista con reloj fijo y azar con semilla', () => {
		const a = uuidV7Generator(fixedClock('2026-12-01T00:00:00Z'), seededRandomSource(1));
		const b = uuidV7Generator(fixedClock('2026-12-01T00:00:00Z'), seededRandomSource(1));

		expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
	});

	it('mantiene el orden aunque muchos ids caigan en el mismo milisegundo', () => {
		const ids = uuidV7Generator(fixedClock('2026-12-01T00:00:00Z'), seededRandomSource(3));
		const generated = Array.from({ length: 5000 }, () => ids.next());

		expect(new Set(generated).size).toBe(generated.length);
		expect([...generated].sort()).toEqual(generated);
	});

	it('nunca retrocede aunque el reloj del dispositivo vuelva atrás', () => {
		const clock = clockFrom(['2026-12-01T00:00:01Z', '2026-12-01T00:00:00Z']);
		const ids = uuidV7Generator(clock, seededRandomSource(4));
		const first = ids.next();
		const second = ids.next();

		expect(second > first).toBe(true);
	});

	it('ordena por tiempo los ids de milisegundos distintos', () => {
		const clock = clockFrom(['2026-12-01T00:00:00Z', '2026-12-01T00:00:00.001Z']);
		const ids = uuidV7Generator(clock, seededRandomSource(5));

		const first = ids.next();
		const second = ids.next();

		expect(first < second).toBe(true);
	});
});
