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

const viewOf = async (core: TestCore) => {
	const view = await core.motivation.getTerritoryView(TERRITORY);
	if (!view.ok) throw new Error(view.error);
	return view.value;
};
const stateOf = async (core: TestCore, conceptId: string) =>
	(await viewOf(core)).zones.find((z) => z.conceptId === conceptId)?.state;

describe('getTerritoryView', () => {
	it('un usuario nuevo ve la base disponible y el resto en la niebla', async () => {
		const core = createTestCore({ territories: [territory] });
		const view = await viewOf(core);
		expect(view.territory.title).toBe('Ángulos');
		expect(view.zones.map((z) => [z.conceptId, z.state, z.objectives])).toEqual([
			['grados', 'open', [GRADOS]],
			['radianes', 'fog', [RADIAN, CONVERTIR]]
		]);
		expect(view.currentZone).toBe('grados');
		expect(view.flagZone).toBeNull();
	});

	it('cada zona dice qué zonas necesita y si ya están conquistadas', async () => {
		const core = createTestCore({ territories: [territory] });
		const radianes = (await viewOf(core)).zones.find((z) => z.conceptId === 'radianes');
		expect(radianes?.needs).toEqual([{ conceptId: 'grados', title: 'grados', done: false }]);
	});

	it('conquistar la base despeja la niebla del siguiente', async () => {
		const core = createTestCore({ territories: [territory] });
		await answer(core, GRADOS, 's1');
		expect(await stateOf(core, 'grados')).toBe('progress');
		core.clock.advanceDays(1);
		await answer(core, GRADOS, 's2');
		expect(await stateOf(core, 'grados')).toBe('conquered');
		expect(await stateOf(core, 'radianes')).toBe('open');
		const view = await viewOf(core);
		expect([view.flagZone, view.currentZone]).toEqual(['grados', 'radianes']);
		expect(view.count).toMatchObject({ conquered: 1, open: 1 });
	});

	it('cada zona trae su altura (más alta cuanto más adentro) y arranca sin dominar', async () => {
		const core = createTestCore({ territories: [territory] });
		const zones = (await viewOf(core)).zones;
		const tier = (id: string) => zones.find((z) => z.conceptId === id)?.tier ?? 0;
		expect(tier('radianes')).toBeGreaterThanOrEqual(tier('grados'));
		expect(zones.every((z) => z.tier >= 1 && z.tier <= 4 && !z.mastered)).toBe(true);
	});

	it('lo conquistado se erosiona si no se repasa', async () => {
		const core = createTestCore({ territories: [territory] });
		await answer(core, GRADOS, 's1');
		core.clock.advanceDays(1);
		await answer(core, GRADOS, 's2');
		core.clock.advanceDays(60);
		expect(await stateOf(core, 'grados')).toBe('eroding');
	});

	it('el compañero se para en la zona de la meta fijada', async () => {
		const core = createTestCore({ territories: [territory] });
		await core.progress.record({
			type: 'GoalSet',
			payload: { territoryId: TERRITORY, objectiveId: CONVERTIR }
		});
		expect((await viewOf(core)).currentZone).toBe('radianes');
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
