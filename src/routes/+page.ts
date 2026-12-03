import { getApp, localDay } from '#lib/composition/browser';
import { pauseRange } from '#lib/modules/motivation';
import type { TerritoryId } from '#lib/shared/kernel/ids';

// Inicio: la bienvenida la primera vez y, después, el archipiélago con una tarjeta por isla. La
// promesa no se espera acá: la página muestra un skeleton si la primera carga tarda
// (ux.md → «Cargas»).
export function load() {
	return { home: loadHome() };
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
			const goal = (await app.progress.readJournal()).findLast((e) => e.type === 'GoalSet');
			// Elegir la isla que ya está elegida no escribe nada: el diario no se llena de repetidos.
			if (goal?.type === 'GoalSet' && goal.payload.territoryId === territoryId) return;
			await app.progress.record({ type: 'GoalSet', payload: { territoryId } });
		};

		// La isla en curso es la última meta del diario, si sigue publicada.
		const goal = journal.findLast((e) => e.type === 'GoalSet');
		const currentId =
			goal?.type === 'GoalSet' && territories?.some((t) => t.id === goal.payload.territoryId)
				? goal.payload.territoryId
				: null;
		if (!currentId || !territories) return { kind: 'welcome' as const, territories, choose };

		const [views, streak] = await Promise.all([
			Promise.all(territories.map((t) => app.motivation.getTerritoryView(t.id))),
			app.motivation.getStreak()
		]);
		return {
			kind: 'archipelago' as const,
			islands: views.flatMap((v) => (v.ok ? [v.value] : [])),
			currentId,
			streak,
			choose,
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
