import type { MisconceptionId, ObjectiveId } from '#lib/shared/kernel/ids';
import { chronological, type ExerciseAnswered } from './journal-event';
import { isMirage } from './mirage';

export interface ActiveMisconception {
	misconceptionId: MisconceptionId;
	objectiveId: ObjectiveId;
	occurrences: number;
	lastDetectedAt: string;
	/** Alguna de las veces se cometió con confianza 3. */
	mirage: boolean;
}

/**
 * Errores típicos detectados que siguen vigentes. Uno deja de estar activo cuando el usuario
 * acierta sin pistas un ejercicio del mismo objetivo: es la evidencia de que lo corrigió.
 */
export function activeMisconceptions(answers: readonly ExerciseAnswered[]): ActiveMisconception[] {
	const active = new Map<MisconceptionId, ActiveMisconception>();
	for (const answer of chronological(answers)) {
		const { misconceptionId, objectiveId, correct, hintsUsed, selfGraded } = answer.payload;
		if (misconceptionId) {
			const previous = active.get(misconceptionId);
			active.set(misconceptionId, {
				misconceptionId,
				objectiveId,
				occurrences: (previous?.occurrences ?? 0) + 1,
				lastDetectedAt: answer.occurredAt,
				mirage: (previous?.mirage ?? false) || isMirage(answer)
			});
		} else if (correct && hintsUsed === 0 && !selfGraded) {
			for (const [id, misconception] of active) {
				if (misconception.objectiveId === objectiveId) active.delete(id);
			}
		}
	}
	return [...active.values()];
}
