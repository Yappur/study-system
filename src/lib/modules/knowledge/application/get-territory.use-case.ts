import type { TerritoryId } from '#lib/shared/kernel/ids';
import type { ContentLibrary } from './content-library';

export function makeGetTerritory({ library }: { library: ContentLibrary }) {
	return function getTerritory(id: TerritoryId) {
		return library.territory(id);
	};
}
