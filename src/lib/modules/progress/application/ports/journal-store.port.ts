import type { ObjectiveId, Uuid } from '#lib/shared/kernel/ids';
import type { AnyJournalEvent, EventOfType, JournalEventType } from '../../domain/journal-event';

// Escribir y leer están separados (segregación de interfaces): quien solo consulta no recibe
// la capacidad de escribir.

export interface JournalWriter {
	/** Idempotente: agregar un evento cuyo id ya existe no hace nada (los eventos son inmutables). */
	append(event: AnyJournalEvent): Promise<void>;
}

/** Todas las lecturas devuelven los eventos en orden cronológico (por id). */
export interface JournalReader {
	/** Eventos posteriores al cursor (excluido); sin cursor, el diario completo. */
	readSince(cursor?: Uuid): Promise<AnyJournalEvent[]>;
	readByObjective(objectiveId: ObjectiveId): Promise<AnyJournalEvent[]>;
	readByType<T extends JournalEventType>(type: T): Promise<EventOfType<T>[]>;
}
