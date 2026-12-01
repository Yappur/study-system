import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ObjectiveMastery } from '../domain/mastery';
import type { MasteryStore } from './ports/mastery-store.port';

export function makeGetMastery({ mastery }: { mastery: MasteryStore }) {
	return async function getMastery(objectiveId: ObjectiveId): Promise<ObjectiveMastery> {
		return (await mastery.get(objectiveId)) ?? { objectiveId, level: 'unseen' };
	};
}
