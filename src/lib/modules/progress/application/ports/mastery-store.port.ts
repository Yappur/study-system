import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ObjectiveMastery } from '../../domain/mastery';

/** Caché de la proyección de dominio: se puede borrar y recalcular desde el diario. */
export interface MasteryStore {
	get(objectiveId: ObjectiveId): Promise<ObjectiveMastery | undefined>;
	getAll(): Promise<ObjectiveMastery[]>;
	put(mastery: ObjectiveMastery): Promise<void>;
	clear(): Promise<void>;
}
