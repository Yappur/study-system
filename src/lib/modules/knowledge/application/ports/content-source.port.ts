import type { TerritoryId } from '#lib/shared/kernel/ids';
import type { Result } from '#lib/shared/kernel/result';
import type { PublishedCatalogEntry, PublishedTerritory } from '../../domain/published-territory';

/**
 * - `not-found`: el territorio no está en el catálogo.
 * - `unavailable`: no se pudo leer (sin red y sin caché, por ejemplo).
 * - `invalid`: se leyó, pero no tiene la forma del contenido publicado.
 */
export type ContentError = 'not-found' | 'unavailable' | 'invalid';

export interface ContentSource {
	getCatalog(): Promise<Result<PublishedCatalogEntry[], ContentError>>;
	getTerritory(id: TerritoryId): Promise<Result<PublishedTerritory, ContentError>>;
}
