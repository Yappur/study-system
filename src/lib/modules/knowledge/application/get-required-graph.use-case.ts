import type { TerritoryId } from '#lib/shared/kernel/ids';
import { ok, type Result } from '#lib/shared/kernel/result';
import { type RequiredGraph, requiredGraph } from '../domain/prerequisite-graph';
import type { ContentLibrary } from './content-library';
import type { ContentError } from './ports/content-source.port';

export function makeGetRequiredGraph({ library }: { library: ContentLibrary }) {
	/** El grafo de prerrequisitos obligatorios del territorio (lo recorre el diagnóstico). */
	return async function getRequiredGraph(
		territoryId: TerritoryId
	): Promise<Result<RequiredGraph, ContentError>> {
		const territory = await library.territory(territoryId);
		if (!territory.ok) return territory;
		return ok(requiredGraph(territory.value));
	};
}
