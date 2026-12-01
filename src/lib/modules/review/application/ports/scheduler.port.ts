import type { Rating } from '../../domain/rating';
import type { SchedulerState } from '../../domain/review-card';

export interface ScheduledReview {
	state: SchedulerState;
	due: Date;
}

/**
 * El algoritmo de repaso espaciado (FSRS) detrás de un puerto: el dominio no conoce la librería
 * (modules.md → review). Es síncrono para que aplicar una respuesta no agregue esperas.
 */
export interface Scheduler {
	/** `state` null = primera vez que se califica el objetivo. */
	next(state: SchedulerState | null, rating: Rating, at: Date): ScheduledReview;
	/** Probabilidad estimada de recordar en `at`, entre 0 y 1. */
	retrievability(state: SchedulerState, at: Date): number;
}
