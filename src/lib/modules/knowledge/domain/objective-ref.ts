import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';

export interface ObjectiveRef {
	territoryId?: TerritoryId;
	objectiveId: ObjectiveId;
}

/**
 * Un prerrequisito puede apuntar a otro territorio con `<territory-id>:<id>`. Como los ids de
 * objetivo son únicos en todo el catálogo (regla 14), la parte `<id>` alcanza para buscar su
 * dominio en el diario del usuario.
 */
export function parseObjectiveRef(ref: ObjectiveId): ObjectiveRef {
	const separator = ref.indexOf(':');
	if (separator === -1) return { objectiveId: ref };
	return {
		territoryId: ref.slice(0, separator) as TerritoryId,
		objectiveId: ref.slice(separator + 1) as ObjectiveId
	};
}
