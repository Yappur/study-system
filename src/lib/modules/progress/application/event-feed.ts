import type { AnyJournalEvent } from '../domain/journal-event';

export type JournalListener = (event: AnyJournalEvent) => void | Promise<void>;

/**
 * Suscripción tipada al diario (architecture.md → «Comunicación entre módulos»). No es un bus
 * genérico: solo progress publica, y solo eventos del diario ya guardados.
 */
export interface EventFeed {
	/** Devuelve la función para cancelar la suscripción. */
	subscribe(listener: JournalListener): () => void;
	publish(event: AnyJournalEvent): Promise<void>;
}

export function makeEventFeed(): EventFeed {
	const listeners = new Set<JournalListener>();
	return {
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		async publish(event) {
			// En serie y esperando a cada uno: quien registra sabe que, al volver, las
			// proyecciones de los suscriptores ya están al día.
			for (const listener of [...listeners]) await listener(event);
		}
	};
}
