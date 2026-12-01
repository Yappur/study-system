import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import { type ObjectiveDetails, objectiveDetails } from '../domain/objective-details';
import type { ContentLibrary } from './content-library';
import type { ContentError } from './ports/content-source.port';

export function makeGetObjective({ library }: { library: ContentLibrary }) {
	/**
	 * Busca en todos los territorios visibles: los ids de objetivo son únicos en el catálogo
	 * (regla 14), así que el diario los guarda sin territorio.
	 */
	return async function getObjective(
		objectiveId: ObjectiveId
	): Promise<Result<ObjectiveDetails, ContentError>> {
		const catalog = await library.catalog();
		if (!catalog.ok) return catalog;

		for (const entry of catalog.value) {
			const territory = await library.territory(entry.id);
			if (!territory.ok) return territory;
			const details = objectiveDetails(territory.value, objectiveId);
			if (details) return ok(details);
		}
		return err('not-found');
	};
}
