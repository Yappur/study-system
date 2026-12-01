import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { MasteryStore } from '../application/ports/mastery-store.port';
import type { ObjectiveMastery } from '../domain/mastery';

export function makeMemoryMasteryStore(): MasteryStore {
	const entries = new Map<ObjectiveId, ObjectiveMastery>();
	return {
		async get(objectiveId) {
			const entry = entries.get(objectiveId);
			return entry && structuredClone(entry);
		},
		async getAll() {
			return [...entries.values()].map((entry) => structuredClone(entry));
		},
		async put(mastery) {
			entries.set(mastery.objectiveId, structuredClone(mastery));
		},
		async clear() {
			entries.clear();
		}
	};
}
