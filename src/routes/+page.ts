import { getApp, localDay } from '#lib/composition/browser';
import { pauseRange } from '#lib/modules/motivation';
import { DEFAULT_SESSION_MINUTES } from '#lib/modules/study';
import type { TerritoryId } from '#lib/shared/kernel/ids';

// Inicio: la bienvenida la primera vez y, después, el mapa del territorio elegido. La promesa no
// se espera acá: la página muestra un skeleton si la primera carga tarda (ux.md → «Cargas»).
export function load() {
	return { home: loadHome().then((loaded) => loaded.home) };
}

async function loadHome() {
	try {
		const app = await getApp();
		const [journal, catalog] = await Promise.all([
			app.progress.readJournal(),
			app.knowledge.listTerritories()
		]);
		const territories = catalog.ok ? catalog.value : null;
		const choose = async (territoryId: TerritoryId) => {
			await app.progress.record({ type: 'GoalSet', payload: { territoryId } });
		};

		// El territorio elegido es la última meta del diario, si sigue publicado.
		const goal = journal.findLast((e) => e.type === 'GoalSet');
		const chosen =
			goal?.type === 'GoalSet'
				? territories?.find((t) => t.id === goal.payload.territoryId)
				: undefined;
		if (!chosen) return { home: { kind: 'welcome' as const, territories, choose } };

		const [view, streak, planned] = await Promise.all([
			app.motivation.getTerritoryView(chosen.id),
			app.motivation.getStreak(),
			app.study.planSession({ minutes: DEFAULT_SESSION_MINUTES })
		]);
		return {
			home: {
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
			}
		};
	} catch {
		return { home: null };
	}
}
