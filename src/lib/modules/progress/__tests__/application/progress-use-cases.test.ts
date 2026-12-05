import { describe, expect, it } from 'vitest';
import type { Clock } from '#lib/shared/kernel/clock';
import { uuidV7Generator } from '#lib/shared/kernel/id-generator';
import type { ExerciseId } from '#lib/shared/kernel/ids';
import { seededRandomSource } from '#lib/shared/kernel/random-source';
import { makeEventFeed } from '../../application/event-feed';
import { makeGetActiveMisconceptions } from '../../application/get-active-misconceptions.use-case';
import { makeGetCalibration } from '../../application/get-calibration.use-case';
import { makeGetMastery } from '../../application/get-mastery.use-case';
import { makeGetMasteryMap } from '../../application/get-mastery-map.use-case';
import { makeGetPendingMirages } from '../../application/get-pending-mirages.use-case';
import { makeReadJournal } from '../../application/read-journal.use-case';
import { makeRebuildProjections } from '../../application/rebuild-projections.use-case';
import { makeRecordEvent } from '../../application/record-event.use-case';
import type { ExerciseAnswered, NewJournalEvent } from '../../domain/journal-event';
import { makeMemoryJournalStore } from '../../infrastructure/memory-journal-store';
import { makeMemoryMasteryStore } from '../../infrastructure/memory-mastery-store';
import { DAY, mid, OBJECTIVE, oid, sid } from '../fixtures';

function movableClock(start = '2026-12-01T10:00:00.000Z') {
	let now = Date.parse(start);
	const clock: Clock = { now: () => new Date(now) };
	return { clock, advanceDays: (days: number) => (now += days * DAY) };
}

function setup({ requiresExplanation = false } = {}) {
	const journal = makeMemoryJournalStore();
	const mastery = makeMemoryMasteryStore();
	const feed = makeEventFeed();
	const time = movableClock();
	const ids = uuidV7Generator(time.clock, seededRandomSource(1));
	const explanation = async () => requiresExplanation;
	return {
		journal,
		mastery,
		feed,
		time,
		record: makeRecordEvent({
			journal,
			mastery,
			feed,
			clock: time.clock,
			ids,
			requiresExplanation: explanation
		}),
		getMastery: makeGetMastery({ mastery }),
		getMasteryMap: makeGetMasteryMap({ mastery }),
		getCalibration: makeGetCalibration({ journal }),
		getActiveMisconceptions: makeGetActiveMisconceptions({ journal }),
		getPendingMirages: makeGetPendingMirages({ journal }),
		readJournal: makeReadJournal({ journal }),
		rebuild: makeRebuildProjections({ journal, mastery, requiresExplanation: explanation })
	};
}

const answer = (payload: Partial<ExerciseAnswered['payload']> = {}): NewJournalEvent => ({
	type: 'ExerciseAnswered',
	payload: {
		exerciseId: 'cateto-seno-01' as ExerciseId,
		objectiveId: OBJECTIVE,
		sessionId: sid('s1'),
		context: 'practice',
		correct: true,
		confidence: 2,
		hintsUsed: 0,
		durationMs: 15_000,
		...payload
	}
});

describe('recordEvent', () => {
	it('completa el sobre: id UUIDv7, momento del reloj y versión vigente del tipo', async () => {
		const { record } = setup();
		const event = await record(answer());
		expect(event.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/);
		expect(event.occurredAt).toBe('2026-12-01T10:00:00.000Z');
		expect(event.schemaVersion).toBe(3);
		expect(event.payload).toEqual(answer().payload);
	});

	it('guarda el evento en el diario', async () => {
		const { record, readJournal } = setup();
		const event = await record(answer());
		expect(await readJournal()).toEqual([event]);
	});

	it('actualiza la maestría del objetivo en cada evento', async () => {
		const { record, getMastery, time } = setup();
		await record(answer({ sessionId: sid('s1') }));
		expect((await getMastery(OBJECTIVE)).level).toBe('practicing');
		time.advanceDays(1);
		await record(answer({ sessionId: sid('s2') }));
		expect((await getMastery(OBJECTIVE)).level).toBe('solid');
	});

	it('pregunta al contenido si el objetivo exige explicación para mastered', async () => {
		for (const requiresExplanation of [true, false]) {
			const { record, getMastery, time } = setup({ requiresExplanation });
			await record(answer({ sessionId: sid('s1') }));
			time.advanceDays(1);
			await record(answer({ sessionId: sid('s2') }));
			time.advanceDays(7);
			await record(answer({ sessionId: sid('s3'), context: 'review' }));
			expect((await getMastery(OBJECTIVE)).level).toBe(requiresExplanation ? 'solid' : 'mastered');
		}
	});

	it('avisa a los suscriptores después de guardar y actualizar la maestría', async () => {
		const { record, feed, getMastery } = setup();
		const seen: string[] = [];
		feed.subscribe(async (event) => {
			seen.push(`${event.type}:${(await getMastery(OBJECTIVE)).level}`);
		});
		await record(answer());
		expect(seen).toEqual(['ExerciseAnswered:practicing']);
	});

	it('deja de avisar a quien cancela la suscripción', async () => {
		const { record, feed } = setup();
		let calls = 0;
		const unsubscribe = feed.subscribe(() => {
			calls++;
		});
		await record(answer());
		unsubscribe();
		await record(answer());
		expect(calls).toBe(1);
	});

	it('no toca la maestría con eventos que no son de un objetivo', async () => {
		const { record, getMasteryMap } = setup();
		await record({ type: 'SessionStarted', payload: { sessionId: sid('s1'), plannedMinutes: 20 } });
		expect((await getMasteryMap()).size).toBe(0);
	});
});

describe('consultas', () => {
	it('getMastery devuelve unseen para un objetivo sin eventos', async () => {
		expect(await setup().getMastery(oid('nuevo'))).toEqual({
			objectiveId: 'nuevo',
			level: 'unseen'
		});
	});

	it('readJournal devuelve solo lo posterior al cursor', async () => {
		const { record, readJournal } = setup();
		const first = await record(answer());
		const second = await record(answer());
		expect(await readJournal(first.id)).toEqual([second]);
	});

	it('getCalibration filtra por rango de fechas', async () => {
		const { record, getCalibration, time } = setup();
		await record(answer({ confidence: 3, correct: false }));
		time.advanceDays(7);
		await record(answer({ confidence: 1 }));
		const secondWeek = await getCalibration({ from: '2026-12-08T00:00:00.000Z' });
		expect(secondWeek.answers).toBe(1);
		expect((await getCalibration()).answers).toBe(2);
	});

	it('getActiveMisconceptions y getPendingMirages leen las respuestas del diario', async () => {
		const { record, getActiveMisconceptions, getPendingMirages } = setup();
		await record(answer({ correct: false, confidence: 3, misconceptionId: mid('seno-adyacente') }));
		expect((await getActiveMisconceptions()).map((m) => m.misconceptionId)).toEqual([
			'seno-adyacente'
		]);
		expect((await getPendingMirages()).map((m) => m.objectiveId)).toEqual([OBJECTIVE]);
	});
});

describe('rebuildProjections', () => {
	it('recalcula la maestría desde el diario aunque la caché se haya perdido', async () => {
		const { record, mastery, rebuild, getMastery, time } = setup();
		await record(answer({ sessionId: sid('s1') }));
		time.advanceDays(1);
		await record(answer({ sessionId: sid('s2') }));
		await mastery.clear();
		await mastery.put({ objectiveId: oid('fantasma'), level: 'mastered' });

		await rebuild();

		expect((await getMastery(OBJECTIVE)).level).toBe('solid');
		expect((await getMastery(oid('fantasma'))).level).toBe('unseen');
	});
});
