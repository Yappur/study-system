import { Dexie, type EntityTable } from 'dexie';
import type { AnyJournalEvent } from '../domain/journal-event';
import type { ObjectiveMastery } from '../domain/mastery';

/** El evento más su marca de sincronización (fase 2). 0/1 porque IndexedDB no indexa booleanos. */
export type JournalRow = AnyJournalEvent & { synced: 0 | 1 };

export interface MetaRow {
	key: string;
	value: unknown;
}

export type ProgressDatabase = Dexie & {
	journal: EntityTable<JournalRow, 'id'>;
	mastery: EntityTable<ObjectiveMastery, 'objectiveId'>;
	meta: EntityTable<MetaRow, 'key'>;
};

/**
 * Una base por módulo: progress no comparte la suya con review, porque un módulo no puede usar
 * la infraestructura de otro. Las proyecciones se recalculan, así que no hace falta una
 * transacción que cruce bases.
 */
export const PROGRESS_DATABASE_NAME = 'atlas-progress';

export function openProgressDatabase(
	name = PROGRESS_DATABASE_NAME,
	options?: ConstructorParameters<typeof Dexie>[1]
): ProgressDatabase {
	const db = new Dexie(name, options) as ProgressDatabase;
	// Cambiar este esquema exige una versión nueva, nunca editar la 1.
	db.version(1).stores({
		journal: 'id, type, occurredAt, payload.objectiveId, synced',
		mastery: 'objectiveId, level',
		meta: 'key'
	});
	return db;
}
