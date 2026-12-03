import { describe, expect, it } from 'vitest';
import { zoneTier } from '../../domain/zone-height';

describe('zoneTier', () => {
	it('keeps a root zone with only recall objectives at the base', () => {
		expect(zoneTier({ kinds: ['remember'], depth: 0, maxDepth: 5 })).toBe(1);
	});

	it('makes the deepest zone with transfer objectives a peak', () => {
		expect(zoneTier({ kinds: ['remember', 'transfer'], depth: 5, maxDepth: 5 })).toBe(4);
	});

	it('uses the most demanding objective of the zone', () => {
		const easy = zoneTier({ kinds: ['remember'], depth: 2, maxDepth: 4 });
		const hard = zoneTier({ kinds: ['remember', 'apply'], depth: 2, maxDepth: 4 });
		expect(hard).toBeGreaterThan(easy);
	});

	it('rises with the depth in the prerequisites', () => {
		const shallow = zoneTier({ kinds: ['understand'], depth: 0, maxDepth: 6 });
		const deep = zoneTier({ kinds: ['understand'], depth: 6, maxDepth: 6 });
		expect(deep).toBeGreaterThan(shallow);
	});

	it('does not divide by zero in a territory without prerequisites', () => {
		expect(zoneTier({ kinds: ['apply'], depth: 0, maxDepth: 0 })).toBe(2);
	});
});
