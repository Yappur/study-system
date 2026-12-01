import type { TerritoryId } from '#lib/shared/kernel/ids';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import { type Neighborhood, neighborhood } from '../domain/neighborhood';
import type { ContentLibrary } from './content-library';
import type { ContentError } from './ports/content-source.port';

export function makeGetNeighborhood({ library }: { library: ContentLibrary }) {
	return async function getNeighborhood(
		territoryId: TerritoryId,
		conceptId: string,
		depth: number
	): Promise<Result<Neighborhood, ContentError>> {
		const territory = await library.territory(territoryId);
		if (!territory.ok) return territory;
		const result = neighborhood(territory.value, conceptId, depth);
		return result ? ok(result) : err('not-found');
	};
}
