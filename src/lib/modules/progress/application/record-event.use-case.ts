import type { Clock } from '#lib/shared/kernel/clock';
import type { IdGenerator } from '#lib/shared/kernel/id-generator';
import {
	type AnyJournalEvent,
	CURRENT_SCHEMA_VERSION,
	type NewJournalEvent,
	objectiveOf
} from '../domain/journal-event';
import { computeMastery } from '../domain/mastery';
import type { EventFeed } from './event-feed';
import type { ExplanationRequirement } from './explanation-requirement';
import type { JournalReader, JournalWriter } from './ports/journal-store.port';
import type { MasteryStore } from './ports/mastery-store.port';

export interface RecordEventDeps {
	journal: JournalWriter & JournalReader;
	mastery: MasteryStore;
	feed: EventFeed;
	clock: Clock;
	ids: IdGenerator;
	requiresExplanation: ExplanationRequirement;
}

/**
 * Única forma de cambiar el estado del usuario: agrega un evento inmutable al diario, actualiza
 * la maestría del objetivo afectado y avisa a los suscriptores (review, motivation).
 */
export function makeRecordEvent(deps: RecordEventDeps) {
	return async function recordEvent(input: NewJournalEvent): Promise<AnyJournalEvent> {
		const event = {
			id: deps.ids.next(),
			type: input.type,
			schemaVersion: CURRENT_SCHEMA_VERSION[input.type],
			occurredAt: deps.clock.now().toISOString(),
			payload: input.payload
		} as AnyJournalEvent;
		await deps.journal.append(event);

		const objectiveId = objectiveOf(event);
		if (objectiveId) {
			// Incremental: solo se recalcula el objetivo del evento, con sus propios eventos.
			const events = await deps.journal.readByObjective(objectiveId);
			const requiresExplanation = await deps.requiresExplanation(objectiveId);
			await deps.mastery.put(computeMastery(objectiveId, events, { requiresExplanation }));
		}

		await deps.feed.publish(event);
		return event;
	};
}
