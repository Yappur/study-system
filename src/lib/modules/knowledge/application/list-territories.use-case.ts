import type { ContentLibrary } from './content-library';

export function makeListTerritories({ library }: { library: ContentLibrary }) {
	return function listTerritories() {
		return library.catalog();
	};
}
