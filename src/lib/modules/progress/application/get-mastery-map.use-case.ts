import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ObjectiveMastery } from '../domain/mastery';
import type { MasteryStore } from './ports/mastery-store.port';

/** Los objetivos que no aparecen en el mapa están en `unseen`. */
export function makeGetMasteryMap({ mastery }: { mastery: MasteryStore }) {
	return async function getMasteryMap(): Promise<Map<ObjectiveId, ObjectiveMastery>> {
		const all = await mastery.getAll();
		return new Map(all.map((entry) => [entry.objectiveId, entry]));
	};
}
