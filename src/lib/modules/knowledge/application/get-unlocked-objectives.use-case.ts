import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import { ok, type Result } from '#lib/shared/kernel/result';
import { unlockedObjectives } from '../domain/prerequisite-graph';
import type { Objective } from '../domain/territory.schema';
import type { ContentLibrary } from './content-library';
import type { ContentError } from './ports/content-source.port';

export function makeGetUnlockedObjectives({ library }: { library: ContentLibrary }) {
	/** `solid`: objetivos que están al menos en nivel `solid` según progress. */
	return async function getUnlockedObjectives(
		territoryId: TerritoryId,
		solid: ReadonlySet<ObjectiveId>
	): Promise<Result<Objective[], ContentError>> {
		const catalog = await library.catalog();
		if (!catalog.ok) return catalog;
		const territory = await library.territory(territoryId);
		if (!territory.ok) return territory;

		const known = new Set(catalog.value.map((entry) => entry.id));
		return ok(unlockedObjectives(territory.value, solid, known));
	};
}
