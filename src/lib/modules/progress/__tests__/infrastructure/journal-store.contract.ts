import { describe, expect, it } from 'vitest';
import type { JournalReader, JournalWriter } from '../../application/ports/journal-store.port';
import { answered, introduced, oid, selfChecked, sessionStarted } from '../fixtures';

export function describeJournalStoreContract(
	name: string,
	make: () => JournalWriter & JournalReader
) {
	describe(`${name} (contrato JournalWriter + JournalReader)`, () => {
		it('devuelve el diario en orden cronológico aunque los eventos lleguen desordenados', async () => {
			const store = make();
			const [first, second, third] = [introduced(), answered(), sessionStarted()];
			for (const event of [third!, first!, second!]) await store.append(event);
			expect(await store.readSince()).toEqual([first, second, third]);
		});

		it('agregar un evento repetido no lo duplica ni lo modifica', async () => {
			const store = make();
			const event = answered();
			await store.append(event);
			await store.append({ ...event, payload: { ...event.payload, correct: false } });
			expect(await store.readSince()).toEqual([event]);
		});

		it('readSince excluye el cursor y todo lo anterior', async () => {
			const store = make();
			const events = [answered(), answered(), answered()];
			for (const event of events) await store.append(event);
			expect(await store.readSince(events[0]!.id)).toEqual(events.slice(1));
			expect(await store.readSince(events[2]!.id)).toEqual([]);
		});

		it('readByObjective trae todos los eventos del objetivo y ninguno más', async () => {
			const store = make();
			const mine = [introduced(), answered(), selfChecked(3)];
			const other = answered({ objectiveId: oid('otro') });
			for (const event of [...mine, other, sessionStarted()]) await store.append(event);
			expect(await store.readByObjective(mine[0]!.payload.objectiveId)).toEqual(mine);
		});

		it('readByType trae solo los eventos de ese tipo', async () => {
			const store = make();
			const answers = [answered(), answered({ correct: false })];
			for (const event of [introduced(), ...answers, sessionStarted()]) await store.append(event);
			expect(await store.readByType('ExerciseAnswered')).toEqual(answers);
		});

		it('con el diario vacío todas las lecturas devuelven listas vacías', async () => {
			const store = make();
			expect(await store.readSince()).toEqual([]);
			expect(await store.readByObjective(oid('x'))).toEqual([]);
			expect(await store.readByType('GoalSet')).toEqual([]);
		});
	});
}
