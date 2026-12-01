import type { TerritoryId } from '#lib/shared/kernel/ids';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import type { PublishedCatalogEntry, PublishedTerritory } from '../domain/published-territory';
import type { Territory } from '../domain/territory.schema';
import type { ContentError, ContentSource } from './ports/content-source.port';

export type TerritoryStatus = Territory['status'];

export interface ContentLibraryDeps {
	source: ContentSource;
	/** Qué estados ve la app: en producción solo `published`; en desarrollo, todos. */
	visibleStatuses: readonly TerritoryStatus[];
}

export interface ContentLibrary {
	catalog(): Promise<Result<PublishedCatalogEntry[], ContentError>>;
	territory(id: TerritoryId): Promise<Result<PublishedTerritory, ContentError>>;
}

/**
 * Punto común de los casos de uso: aplica la visibilidad por estado y guarda en memoria lo
 * que ya se cargó, para que consultar el grafo no vuelva a leer el territorio cada vez.
 */
export function makeContentLibrary({
	source,
	visibleStatuses
}: ContentLibraryDeps): ContentLibrary {
	let catalogRequest: Promise<Result<PublishedCatalogEntry[], ContentError>> | undefined;
	const territoryRequests = new Map<
		TerritoryId,
		Promise<Result<PublishedTerritory, ContentError>>
	>();

	const catalog = () => {
		catalogRequest ??= source.getCatalog().then((result) => {
			// Un fallo no se guarda: el próximo intento puede tener red.
			if (!result.ok) catalogRequest = undefined;
			if (!result.ok) return result;
			return ok(result.value.filter((entry) => visibleStatuses.includes(entry.status)));
		});
		return catalogRequest;
	};

	const territory = async (id: TerritoryId) => {
		const entries = await catalog();
		if (!entries.ok) return entries;
		if (!entries.value.some((entry) => entry.id === id)) return err('not-found' as const);

		let request = territoryRequests.get(id);
		if (!request) {
			request = source.getTerritory(id).then((result) => {
				if (!result.ok) territoryRequests.delete(id);
				return result;
			});
			territoryRequests.set(id, request);
		}
		return request;
	};

	return { catalog, territory };
}
