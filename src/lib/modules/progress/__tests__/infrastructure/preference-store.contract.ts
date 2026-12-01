import { describe, expect, it } from 'vitest';
import type { PreferenceStore } from '../../application/ports/preference-store.port';

export function describePreferenceStoreContract(name: string, create: () => PreferenceStore) {
	describe(`${name} (contrato de PreferenceStore)`, () => {
		it('devuelve undefined si la preferencia no existe', async () => {
			expect(await create().get('companion')).toBeUndefined();
		});

		it('guarda y reemplaza el valor', async () => {
			const store = create();
			await store.set('companion', 'sapo');
			await store.set('companion', 'carpincho');
			expect(await store.get('companion')).toBe('carpincho');
		});
	});
}
