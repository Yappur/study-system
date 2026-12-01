import { getApp } from '#lib/composition/browser';
import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import type { PageLoad } from './$types';

// Los ids de territorio salen del contenido publicado, que no se conoce al compilar la app. Sin
// red, el service worker responde esta ruta con el cascarón de la app.
export const prerender = false;

export const load: PageLoad = async ({ params }) => {
	const territoryId = params.territoryId as TerritoryId;
	try {
		const app = await getApp();
		const view = await app.motivation.getTerritoryView(territoryId);
		return {
			map: {
				view,
				setGoal: async (objectiveId: ObjectiveId) => {
					await app.progress.record({ type: 'GoalSet', payload: { territoryId, objectiveId } });
				}
			}
		};
	} catch {
		return { map: null };
	}
};
