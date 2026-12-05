import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { chronological, type ExerciseAnswered } from './journal-event';

/**
 * Espejismo: un error cometido con confianza 3. Se corrige mejor tras el feedback, pero tiende a
 * volver si no se repasa (pedagogy.md, principio 5), por eso tiene prioridad en el repaso.
 */
export const MIRAGE_CONFIDENCE = 3;

export function isMirage(answer: ExerciseAnswered): boolean {
	return !answer.payload.correct && answer.payload.confidence === MIRAGE_CONFIDENCE;
}

export interface PendingMirage {
	objectiveId: ObjectiveId;
	/** El espejismo más reciente del objetivo. */
	occurredAt: string;
}

/** Objetivos con un espejismo que todavía no se corrigió con un acierto sin pistas. */
export function pendingMirages(answers: readonly ExerciseAnswered[]): PendingMirage[] {
	const pending = new Map<ObjectiveId, string>();
	for (const answer of chronological(answers)) {
		const { objectiveId, correct, hintsUsed, selfGraded } = answer.payload;
		if (isMirage(answer)) pending.set(objectiveId, answer.occurredAt);
		else if (correct && hintsUsed === 0 && !selfGraded) pending.delete(objectiveId);
	}
	return [...pending].map(([objectiveId, occurredAt]) => ({ objectiveId, occurredAt }));
}
