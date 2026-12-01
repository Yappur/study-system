import type { PracticeItem } from './exercise';

/**
 * La siguiente pista después de haber usado `hintsUsed`. En un numérico las pistas de la
 * variante ya traen los valores sustituidos, así que tienen prioridad.
 */
export function getNextHint(item: PracticeItem, hintsUsed: number): string | null {
	const hints = item.variant?.hints ?? item.exercise.hints;
	return hints[hintsUsed] ?? null;
}
