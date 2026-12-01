import { describe, expect, it } from 'vitest';
import { createTestCore, type TestCore } from '#lib/composition/testing';
import type { SessionId } from '#lib/modules/progress';
import type { ExerciseId, ObjectiveId } from '#lib/shared/kernel/ids';
import { CONVERTIR, GRADOS, RADIAN, TERRITORY, territory } from '../fixtures';

async function answer(core: TestCore, objectiveId: ObjectiveId, session: string, correct = true) {
	await core.progress.record({
		type: 'ExerciseAnswered',
		payload: {
			exerciseId: 'grados-1' as ExerciseId,
			objectiveId,
			sessionId: session as SessionId,
			context: 'practice',
			correct,
			confidence: 2,
			hintsUsed: 0,
			durationMs: 1000
		}
	});
}

async function completeSession(core: TestCore, session: string, steps = 3) {
	await core.progress.record({
		type: 'SessionCompleted',
		payload: { sessionId: session as SessionId, completedSteps: steps }
	});
}

const stateOf = async (core: TestCore, id: ObjectiveId) => {
	const view = await core.motivation.getTerritoryView(TERRITORY);
	if (!view.ok) throw new Error(view.error);
	return view.value.nodes.find((n) => n.objectiveId === id)?.state;
};

describe('getTerritoryView', () => {
	it('un usuario nuevo ve la base disponible y el resto en la niebla', async () => {
		const core = createTestCore({ territories: [territory] });
		const view = await core.motivation.getTerritoryView(TERRITORY);
		expect(view.ok && view.value.territory.title).toBe('Ángulos');
		expect(view.ok && view.value.nodes.map((n) => [n.objectiveId, n.state, n.layer])).toEqual([
			[GRADOS, 'open', 0],
			[RADIAN, 'fog', 1],
			[CONVERTIR, 'fog', 2]
		]);
	});

	it('conquistar la base despeja la niebla del siguiente', async () => {
		const core = createTestCore({ territories: [territory] });
		await answer(core, GRADOS, 's1');
		expect(await stateOf(core, GRADOS)).toBe('progress');
		core.clock.advanceDays(1);
		await answer(core, GRADOS, 's2');
		expect(await stateOf(core, GRADOS)).toBe('conquered');
		expect(await stateOf(core, RADIAN)).toBe('open');
	});

	it('lo conquistado se erosiona si no se repasa', async () => {
		const core = createTestCore({ territories: [territory] });
		await answer(core, GRADOS, 's1');
		core.clock.advanceDays(1);
		await answer(core, GRADOS, 's2');
		core.clock.advanceDays(60);
		expect(await stateOf(core, GRADOS)).toBe('eroding');
	});

	it('marca la meta fijada en el territorio', async () => {
		const core = createTestCore({ territories: [territory] });
		await core.progress.record({
			type: 'GoalSet',
			payload: { territoryId: TERRITORY, objectiveId: CONVERTIR }
		});
		const view = await core.motivation.getTerritoryView(TERRITORY);
		expect(view.ok && view.value.nodes.filter((n) => n.isGoal).map((n) => n.objectiveId)).toEqual([
			CONVERTIR
		]);
	});

	it('mirar el mapa no escribe nada en el diario', async () => {
		const core = createTestCore({ territories: [territory] });
		await core.motivation.getTerritoryView(TERRITORY);
		await core.motivation.getStreak();
		expect(await core.progress.readJournal()).toEqual([]);
	});
});

describe('getStreak', () => {
	it('cuenta los días con sesiones completas y respeta las pausas', async () => {
		const core = createTestCore({ territories: [territory], now: '2026-12-01T10:00:00.000Z' });
		await completeSession(core, 's1');
		core.clock.advanceDays(1);
		await completeSession(core, 's2');
		core.clock.advanceDays(1);
		await core.progress.record({
			type: 'StreakPaused',
			payload: { from: '2026-12-03', until: '2026-12-04' }
		});
		core.clock.advanceDays(2);
		await completeSession(core, 's3');

		expect(await core.motivation.getStreak()).toEqual({
			days: 3,
			studiedToday: true,
			pausedUntil: null
		});
	});

	it('una sesión sin pasos completados no cuenta', async () => {
		const core = createTestCore({ territories: [territory] });
		await completeSession(core, 's1', 0);
		expect((await core.motivation.getStreak()).days).toBe(0);
	});
});
