import { getApp, localDay } from '#lib/composition/browser';
import { pauseRange } from '#lib/modules/motivation';
import { DEFAULT_SESSION_MINUTES } from '#lib/modules/study';

// Isla: el mapa del territorio elegido (la última meta del diario). La promesa no se espera
// acá: la página muestra un skeleton si la primera carga tarda (ux.md → «Cargas»). Sin meta,
// la página vuelve al archipiélago.
export function load() {
	return { home: loadIsland() };
}

async function loadIsland() {
	try {
		const app = await getApp();
		const [journal, catalog] = await Promise.all([
			app.progress.readJournal(),
			app.knowledge.listTerritories()
		]);
		const goal = journal.findLast((e) => e.type === 'GoalSet');
		const chosen =
			goal?.type === 'GoalSet' && catalog.ok
				? catalog.value.find((t) => t.id === goal.payload.territoryId)
				: undefined;
		if (!chosen) return { kind: 'none' as const };

		const [view, streak, planned] = await Promise.all([
			app.motivation.getTerritoryView(chosen.id),
			app.motivation.getStreak(),
			app.study.planSession({ minutes: DEFAULT_SESSION_MINUTES })
		]);
		return {
			kind: 'map' as const,
			view,
			streak,
			plan: planned.ok ? planned.value.plan : null,
			pauseStreak: async (days: number) => {
				await app.progress.record({
					type: 'StreakPaused',
					payload: pauseRange(localDay(app.clock.now()), days)
				});
			}
		};
	} catch {
		return null;
	}
}
