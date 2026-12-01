import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { type AnyJournalEvent, objectiveOf } from '../domain/journal-event';
import { computeMastery } from '../domain/mastery';
import type { ExplanationRequirement } from './explanation-requirement';
import type { JournalReader } from './ports/journal-store.port';
import type { MasteryStore } from './ports/mastery-store.port';

export interface RebuildProjectionsDeps {
	journal: JournalReader;
	mastery: MasteryStore;
	requiresExplanation: ExplanationRequirement;
}

/**
 * Recalcula la maestría de todos los objetivos desde el diario. Es para recuperación: cuando
 * cambia una regla de la escalera o la caché se corrompe. El uso normal es incremental.
 */
export function makeRebuildProjections({
	journal,
	mastery,
	requiresExplanation
}: RebuildProjectionsDeps) {
	return async function rebuildProjections(): Promise<void> {
		const byObjective = new Map<ObjectiveId, AnyJournalEvent[]>();
		for (const event of await journal.readSince()) {
			const objectiveId = objectiveOf(event);
			if (objectiveId)
				byObjective.set(objectiveId, [...(byObjective.get(objectiveId) ?? []), event]);
		}

		const projections = await Promise.all(
			[...byObjective].map(async ([objectiveId, events]) =>
				computeMastery(objectiveId, events, {
					requiresExplanation: await requiresExplanation(objectiveId)
				})
			)
		);
		await mastery.clear();
		for (const projection of projections) await mastery.put(projection);
	};
}
