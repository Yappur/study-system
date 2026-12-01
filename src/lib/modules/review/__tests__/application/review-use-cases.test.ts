import { describe, expect, it } from 'vitest';
import type { AnyJournalEvent, ObjectiveMastery } from '#lib/modules/progress';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { makeApplyAnswer } from '../../application/apply-answer.use-case';
import { makeGetDueObjectives } from '../../application/get-due-objectives.use-case';
import { makeGetFadingObjectives } from '../../application/get-fading-objectives.use-case';
import { makeGetForecast } from '../../application/get-forecast.use-case';
import { makeGetRetrievability } from '../../application/get-retrievability.use-case';
import { makeRebuildCards } from '../../application/rebuild-cards.use-case';
import { makeMemoryReviewCardStore } from '../../infrastructure/memory-review-card-store';
import { makeMemoryScheduler } from '../../infrastructure/memory-scheduler';
import { answered, daysAfterStart, OBJECTIVE, oid } from '../fixtures';

function setup(journal: AnyJournalEvent[] = [], mastery: ObjectiveMastery[] = []) {
	const cards = makeMemoryReviewCardStore();
	const scheduler = makeMemoryScheduler();
	const masteryMap = new Map<ObjectiveId, ObjectiveMastery>(mastery.map((m) => [m.objectiveId, m]));
	return {
		cards,
		applyAnswer: makeApplyAnswer({ cards, scheduler }),
		rebuildCards: makeRebuildCards({ cards, scheduler, readJournal: async () => journal }),
		getDueObjectives: makeGetDueObjectives({ cards }),
		getRetrievability: makeGetRetrievability({ cards, scheduler }),
		getForecast: makeGetForecast({ cards }),
		getFadingObjectives: makeGetFadingObjectives({
			cards,
			scheduler,
			getMasteryMap: async () => masteryMap
		})
	};
}

describe('applyAnswer', () => {
	it('crea la tarjeta del objetivo con la primera respuesta de práctica', async () => {
		const { applyAnswer, cards } = setup();
		const event = answered();
		await applyAnswer(event);
		expect(await cards.get(OBJECTIVE)).toMatchObject({
			objectiveId: OBJECTIVE,
			lastReviewedAt: event.occurredAt,
			lastEventId: event.id,
			reviews: 1,
			// Memoria: Good la primera vez = 3 días.
			due: daysAfterStart(3).toISOString()
		});
	});

	it('ignora sondeos, desafíos y eventos que no son respuestas', async () => {
		const { applyAnswer, cards } = setup();
		await applyAnswer(answered({ context: 'pretest' }));
		await applyAnswer(answered({ context: 'challenge' }));
		await applyAnswer({
			id: answered().id,
			type: 'SessionStarted',
			schemaVersion: 1,
			occurredAt: daysAfterStart(0).toISOString(),
			payload: { sessionId: 's' as never, plannedMinutes: 10 }
		});
		expect(await cards.getAll()).toEqual([]);
	});

	it('no aplica dos veces el mismo evento ni uno más viejo que el último', async () => {
		const { applyAnswer, cards } = setup();
		const older = answered({ day: 0 });
		const newer = answered({ day: 1 });
		await applyAnswer(newer);
		await applyAnswer(newer);
		await applyAnswer(older);
		expect((await cards.get(OBJECTIVE))?.reviews).toBe(1);
	});

	it('un fallo vuelve a vencer el objetivo enseguida', async () => {
		const { applyAnswer, getDueObjectives } = setup();
		await applyAnswer(answered({ day: 0 }));
		await applyAnswer(answered({ day: 1, correct: false }));
		expect(await getDueObjectives(daysAfterStart(1.01))).toEqual([
			expect.objectContaining({ objectiveId: OBJECTIVE })
		]);
	});
});

describe('consultas', () => {
	it('getDueObjectives devuelve solo lo vencido', async () => {
		const { applyAnswer, getDueObjectives } = setup();
		await applyAnswer(answered());
		expect(await getDueObjectives(daysAfterStart(2))).toEqual([]);
		expect((await getDueObjectives(daysAfterStart(3))).map((d) => d.objectiveId)).toEqual([
			OBJECTIVE
		]);
	});

	it('getRetrievability decrece con el tiempo y es null sin tarjeta', async () => {
		const { applyAnswer, getRetrievability } = setup();
		await applyAnswer(answered());
		const soon = await getRetrievability(OBJECTIVE, daysAfterStart(1));
		const later = await getRetrievability(OBJECTIVE, daysAfterStart(10));
		expect(soon).toBeGreaterThan(later ?? 1);
		expect(await getRetrievability(oid('nada'), daysAfterStart(1))).toBeNull();
	});

	it('getForecast cuenta los repasos de los próximos días', async () => {
		const { applyAnswer, getForecast } = setup();
		await applyAnswer(answered());
		expect(await getForecast(daysAfterStart(0), 4)).toEqual([
			{ day: 0, count: 0 },
			{ day: 1, count: 0 },
			{ day: 2, count: 0 },
			{ day: 3, count: 1 }
		]);
	});
});

describe('getFadingObjectives', () => {
	it('marca los objetivos solid o mastered cuya retención bajó del umbral', async () => {
		const other = oid('otro');
		const { applyAnswer, getFadingObjectives } = setup(
			[],
			[
				{ objectiveId: OBJECTIVE, level: 'solid' },
				{ objectiveId: other, level: 'practicing' }
			]
		);
		await applyAnswer(answered());
		await applyAnswer(answered({ objectiveId: other }));

		expect(await getFadingObjectives(daysAfterStart(1))).toEqual([]);
		const fading = await getFadingObjectives(daysAfterStart(10));
		expect(fading.map((f) => [f.objectiveId, f.level])).toEqual([[OBJECTIVE, 'solid']]);
	});
});

describe('rebuildCards', () => {
	it('recalcula las tarjetas desde el diario y da lo mismo que aplicarlas de a una', async () => {
		const journal = [
			answered({ day: 0 }),
			answered({ day: 3, confidence: 3 }),
			answered({ day: 9 })
		];
		const incremental = setup(journal);
		for (const event of journal) await incremental.applyAnswer(event);

		const rebuilt = setup(journal);
		await rebuilt.cards.put({
			...(await incremental.cards.get(OBJECTIVE))!,
			objectiveId: oid('fantasma')
		});
		await rebuilt.rebuildCards();

		expect(await rebuilt.cards.getAll()).toEqual(await incremental.cards.getAll());
	});
});
