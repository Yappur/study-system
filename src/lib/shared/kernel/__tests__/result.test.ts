import { describe, expect, it } from 'vitest';
import { err, ok, type Result } from '../result';

function parsePositive(n: number): Result<number, 'not-positive'> {
	return n > 0 ? ok(n) : err('not-positive');
}

describe('Result', () => {
	it('ok envuelve el valor', () => {
		expect(ok(3)).toEqual({ ok: true, value: 3 });
	});

	it('err envuelve el error', () => {
		expect(err('boom')).toEqual({ ok: false, error: 'boom' });
	});

	it('permite distinguir éxito de error por la propiedad ok', () => {
		const good = parsePositive(2);
		const bad = parsePositive(-1);

		expect(good.ok && good.value).toBe(2);
		expect(!bad.ok && bad.error).toBe('not-positive');
	});
});
