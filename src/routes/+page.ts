import { getApp, localDay } from '#lib/composition/browser';
import { pauseRange } from '#lib/modules/motivation';

export async function load() {
	try {
		const app = await getApp();
		const [streak, due, territories] = await Promise.all([
			app.motivation.getStreak(),
			app.review.getDueObjectives(app.clock.now()),
			app.knowledge.listTerritories()
		]);
		return {
			home: {
				streak,
				dueCount: due.length,
				territories: territories.ok ? territories.value : null,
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
