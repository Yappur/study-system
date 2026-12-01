import type { Scheduler } from '../application/ports/scheduler.port';
import type { Rating } from '../domain/rating';
import type { SchedulerState } from '../domain/review-card';

/**
 * Retención objetivo de FSRS: un objetivo vence cuando su probabilidad de recordarlo baja a este
 * valor. Coincide con el umbral de `fading` de progress, así «se desvanece» = «le toca repaso».
 */
export const DESIRED_RETENTION = 0.9;

/**
 * Scheduler con ts-fsrs (FSRS-7, parámetros por defecto). El fuzz queda apagado: agrega azar
 * interno a los intervalos y haría que reconstruir las tarjetas desde el diario diera otro
 * resultado. Crear el planificador es asíncrono; usarlo, no.
 *
 * ts-fsrs se importa de forma diferida (~17 KB gzip, ADR 0005): queda en su propio chunk y no
 * suma al JS inicial de la ruta de estudio.
 */
export async function createTsFsrsScheduler(): Promise<Scheduler> {
	const { DefaultScheduler, Rating: FsrsRating } = await import('ts-fsrs');
	const fsrs = await DefaultScheduler({ desiredRetention: DESIRED_RETENTION, enableFuzz: false });
	type FsrsCard = ReturnType<typeof fsrs.newCard>;

	const grades = {
		again: FsrsRating.Again,
		hard: FsrsRating.Hard,
		good: FsrsRating.Good,
		easy: FsrsRating.Easy
	} as const satisfies Record<Rating, number>;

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
			const { card: next } = fsrs.review({ card, grade: grades[rating], now: at });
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
