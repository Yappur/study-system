import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { type AnyJournalEvent, chronological, objectiveOf } from './journal-event';

// Escalera de dominio (pedagogy.md). El nivel sale solo de la evidencia del diario, nunca del
// tiempo invertido, y no baja: la pérdida de retención se expresa con `isFading`.

export const MASTERY_LEVELS = ['unseen', 'introduced', 'practicing', 'solid', 'mastered'] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

/** Aciertos sin pistas, en sesiones distintas, para llegar a `solid`. */
export const SOLID_CORRECT_ANSWERS = 2;
/** Días entre el primer `solid` y el repaso que confirma `mastered`. */
export const MASTERY_REVIEW_DELAY_DAYS = 7;
/**
 * Retención estimada por debajo de la cual un objetivo `solid` o `mastered` está `fading`.
 * Coincide con la retención objetivo de FSRS: un objetivo se desvanece cuando le toca repaso.
 */
export const FADING_RETRIEVABILITY_THRESHOLD = 0.9;
/**
 * Confianza mínima para que un acierto del diagnóstico cuente como práctica. Con «Estoy
 * adivinando» un acierto no dice nada de lo que se sabe (pedagogy.md → «Diagnóstico inicial»).
 */
export const DIAGNOSTIC_MIN_CONFIDENCE = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ObjectiveMastery {
	objectiveId: ObjectiveId;
	level: MasteryLevel;
	/** Momento del primer `solid`: desde ahí se cuentan los días para `mastered`. */
	solidAt?: string;
	masteredAt?: string;
}

export interface MasteryRules {
	/** Si el objetivo tiene `explainChecklist`. Sin checklist no hay explicación que exigir. */
	requiresExplanation: boolean;
}

export function computeMastery(
	objectiveId: ObjectiveId,
	events: readonly AnyJournalEvent[],
	{ requiresExplanation }: MasteryRules
): ObjectiveMastery {
	let introduced = false;
	let practiced = false;
	let explained = !requiresExplanation;
	let lateReviewPassed = false;
	const solidSessions = new Set<string>();
	let solidAt: string | undefined;
	let masteredAt: string | undefined;

	for (const event of chronological(events)) {
		if (objectiveOf(event) !== objectiveId) continue;

		if (event.type === 'ObjectiveIntroduced') introduced = true;
		if (event.type === 'ExplanationSelfChecked') {
			const { checkedItems, totalItems } = event.payload;
			if (totalItems > 0 && checkedItems === totalItems) explained = true;
		}
		if (event.type === 'ExerciseAnswered') {
			const { context, correct, hintsUsed, sessionId, selfGraded } = event.payload;
			if (context === 'pretest') {
				introduced = true;
				continue;
			}
			// El diagnóstico supone, no confirma: como máximo deja el objetivo en `practicing` y no
			// cuenta para `solid` ni para `mastered`. Lo confirman los repasos posteriores.
			if (context === 'diagnostic') {
				if (isDiagnosticPass(event.payload)) practiced = true;
				else introduced = true;
				continue;
			}
			practiced = true;
			// Una tarjeta es práctica, pero no prueba nada para `solid` ni `mastered`.
			const clean = correct && hintsUsed === 0 && !selfGraded;
			if (
				clean &&
				context === 'review' &&
				solidAt &&
				daysBetween(solidAt, event.occurredAt) >= MASTERY_REVIEW_DELAY_DAYS
			) {
				lateReviewPassed = true;
			}
			if (clean && !solidAt) {
				solidSessions.add(sessionId);
				if (solidSessions.size >= SOLID_CORRECT_ANSWERS) solidAt = event.occurredAt;
			}
		}
		if (solidAt && !masteredAt && explained && lateReviewPassed) masteredAt = event.occurredAt;
	}

	const level: MasteryLevel = masteredAt
		? 'mastered'
		: solidAt
			? 'solid'
			: practiced
				? 'practicing'
				: introduced
					? 'introduced'
					: 'unseen';
	return {
		objectiveId,
		level,
		...(solidAt ? { solidAt } : {}),
		...(masteredAt ? { masteredAt } : {})
	};
}

/** Un acierto del diagnóstico que cuenta como evidencia: sin pistas y sin adivinar. */
export function isDiagnosticPass(answer: {
	correct: boolean;
	hintsUsed: number;
	confidence: number;
}): boolean {
	return answer.correct && answer.hintsUsed === 0 && answer.confidence >= DIAGNOSTIC_MIN_CONFIDENCE;
}

export function isAtLeast(level: MasteryLevel, minimum: MasteryLevel): boolean {
	return MASTERY_LEVELS.indexOf(level) >= MASTERY_LEVELS.indexOf(minimum);
}

/** `fading` es transitorio: no cambia el nivel, indica que el objetivo necesita repaso. */
export function isFading(level: MasteryLevel, retrievability: number): boolean {
	return isAtLeast(level, 'solid') && retrievability < FADING_RETRIEVABILITY_THRESHOLD;
}

function daysBetween(from: string, to: string): number {
	return (Date.parse(to) - Date.parse(from)) / DAY_MS;
}
