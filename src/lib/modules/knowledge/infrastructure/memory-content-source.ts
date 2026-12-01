import { err, ok } from '#lib/shared/kernel/result';
import type { ContentSource } from '../application/ports/content-source.port';
import type { PublishedTerritory } from '../domain/published-territory';

/** Contenido ya cargado en memoria: para tests y para la composición de pruebas. */
export function makeMemoryContentSource(territories: PublishedTerritory[]): ContentSource {
	return {
		async getCatalog() {
			return ok(
				territories.map(({ id, title, summary, version, status }) => ({
					id,
					title,
					summary,
					version,
					status,
					file: `territories/${id}.json`
				}))
			);
		},
		async getTerritory(id) {
			const territory = territories.find((t) => t.id === id);
			return territory ? ok(structuredClone(territory)) : err('not-found');
		}
	};
}
