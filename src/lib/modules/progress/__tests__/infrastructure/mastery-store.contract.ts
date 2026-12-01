import { describe, expect, it } from 'vitest';
import type { MasteryStore } from '../../application/ports/mastery-store.port';
import { oid } from '../fixtures';

export function describeMasteryStoreContract(name: string, make: () => MasteryStore) {
	describe(`${name} (contrato MasteryStore)`, () => {
		const solid = {
			objectiveId: oid('sumar'),
			level: 'solid' as const,
			solidAt: '2026-12-02T10:00:00.000Z'
		};

		it('guarda y lee la maestría de un objetivo', async () => {
			const store = make();
			await store.put(solid);
			expect(await store.get(solid.objectiveId)).toEqual(solid);
		});

		it('devuelve undefined para un objetivo sin proyección', async () => {
			expect(await make().get(oid('nada'))).toBeUndefined();
		});

		it('put reemplaza la proyección anterior del objetivo', async () => {
			const store = make();
			await store.put({ objectiveId: solid.objectiveId, level: 'practicing' });
			await store.put(solid);
			expect(await store.getAll()).toEqual([solid]);
		});

		it('clear borra todas las proyecciones', async () => {
			const store = make();
			await store.put(solid);
			await store.put({ objectiveId: oid('restar'), level: 'introduced' });
			await store.clear();
			expect(await store.getAll()).toEqual([]);
		});

		it('lo que se lee no altera lo guardado si se modifica', async () => {
			const store = make();
			await store.put(solid);
			const read = await store.get(solid.objectiveId);
			if (read) read.level = 'mastered';
			expect((await store.get(solid.objectiveId))?.level).toBe('solid');
		});
	});
}
