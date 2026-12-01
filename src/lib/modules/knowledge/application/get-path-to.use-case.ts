import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import { pathTo } from '../domain/prerequisite-graph';
import type { Objective } from '../domain/territory.schema';
import type { ContentLibrary } from './content-library';
import { makeGetObjective } from './get-objective.use-case';
import type { ContentError } from './ports/content-source.port';

export function makeGetPathTo({ library }: { library: ContentLibrary }) {
	const getObjective = makeGetObjective({ library });

	return async function getPathTo(
		objectiveId: ObjectiveId
	): Promise<Result<Objective[], ContentError>> {
		const details = await getObjective(objectiveId);
		if (!details.ok) return details;
		const territory = await library.territory(details.value.territoryId);
		if (!territory.ok) return territory;

		const path = pathTo(territory.value, objectiveId);
		return path ? ok(path) : err('not-found');
	};
}
