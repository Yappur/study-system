import { DefaultScheduler, Rating } from 'ts-fsrs';
import type { Scheduler } from '../application/ports/scheduler.port';
import type { Rating as ReviewRating } from '../domain/rating';
import type { SchedulerState } from '../domain/review-card';

/**
 * Retención objetivo de FSRS: un objetivo vence cuando su probabilidad de recordarlo baja a este
 * valor. Coincide con el umbral de `fading` de progress, así «se desvanece» = «le toca repaso».
 */
export const DESIRED_RETENTION = 0.9;

const GRADES = {
	again: Rating.Again,
	hard: Rating.Hard,
	good: Rating.Good,
	easy: Rating.Easy
} as const satisfies Record<ReviewRating, Rating>;

/**
 * Scheduler con ts-fsrs (FSRS-7, parámetros por defecto). El fuzz queda apagado: agrega azar
 * interno a los intervalos y haría que reconstruir las tarjetas desde el diario diera otro
 * resultado. Crear el planificador es asíncrono; usarlo, no.
 */
export async function createTsFsrsScheduler(): Promise<Scheduler> {
	const fsrs = await DefaultScheduler({ desiredRetention: DESIRED_RETENTION, enableFuzz: false });
	type FsrsCard = ReturnType<typeof fsrs.newCard>;

	// El estado se guarda como JSON (IndexedDB, sincronización): las fechas viajan como texto.
	const toState = (card: FsrsCard): SchedulerState => ({
		...card,
		dueAt: card.dueAt.toISOString(),
		lastReviewAt: card.lastReviewAt?.toISOString() ?? null
	});
	const fromState = (state: SchedulerState): FsrsCard =>
		({
			...state,
			dueAt: new Date(String(state.dueAt)),
			lastReviewAt: typeof state.lastReviewAt === 'string' ? new Date(state.lastReviewAt) : null
		}) as FsrsCard;

	return {
		next(state, rating, at) {
			// Un id fijo: ts-fsrs genera uno al azar, y la proyección tiene que ser determinista.
			const card = state ? fromState(state) : fsrs.newCard({ now: at, cardId: 0 });
			const { card: next } = fsrs.review({ card, grade: GRADES[rating], now: at });
			return { state: toState(next), due: next.dueAt };
		},
		retrievability(state, at) {
			const card = fromState(state);
			if (!card.lastReviewAt) return 0;
			const elapsedDays = Math.max(0, fsrs.chrono.difference(card.lastReviewAt, at));
			return fsrs.model.forgettingCurve(card, elapsedDays);
		}
	};
}
