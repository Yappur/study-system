import { describe, expect, it } from 'vitest';
import type { Uuid } from '#lib/shared/kernel/ids';
import type { ReviewCardStore } from '../../application/ports/review-card-store.port';
import type { ReviewCard } from '../../domain/review-card';
import { oid } from '../fixtures';

const card = (objectiveId: string, due = '2026-12-04T10:00:00.000Z'): ReviewCard => ({
	objectiveId: oid(objectiveId),
	due,
	lastReviewedAt: '2026-12-01T10:00:00.000Z',
	lastEventId: '00000000-0000-7000-8000-000000000001' as Uuid,
	reviews: 1,
	state: { stability: 3.2, nested: { steps: [1, 2] }, lastReviewAt: null }
});

export function describeReviewCardStoreContract(name: string, make: () => ReviewCardStore) {
	describe(`${name} (contrato ReviewCardStore)`, () => {
		it('guarda y lee la tarjeta de un objetivo con su estado completo', async () => {
			const store = make();
			await store.put(card('sumar'));
			expect(await store.get(oid('sumar'))).toEqual(card('sumar'));
		});

		it('devuelve undefined para un objetivo sin tarjeta', async () => {
			expect(await make().get(oid('nada'))).toBeUndefined();
		});

		it('put reemplaza la tarjeta anterior del objetivo', async () => {
			const store = make();
			await store.put(card('sumar'));
			await store.put(card('sumar', '2026-12-09T10:00:00.000Z'));
			expect(await store.getAll()).toEqual([card('sumar', '2026-12-09T10:00:00.000Z')]);
		});

		it('clear borra todas las tarjetas', async () => {
			const store = make();
			await store.put(card('sumar'));
			await store.put(card('restar'));
			await store.clear();
			expect(await store.getAll()).toEqual([]);
		});
	});
}
