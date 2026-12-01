// API pública de review. Los adaptadores (ts-fsrs, Dexie, memoria) no se exportan: solo la
// raíz de composición los instancia y suscribe applyAnswer al diario de progress.

export { type ApplyAnswerDeps, makeApplyAnswer } from './application/apply-answer.use-case';
export { makeGetDueObjectives } from './application/get-due-objectives.use-case';
export {
	type FadingObjective,
	type GetFadingObjectivesDeps,
	makeGetFadingObjectives
} from './application/get-fading-objectives.use-case';
export { makeGetForecast } from './application/get-forecast.use-case';
export { makeGetRetrievability } from './application/get-retrievability.use-case';
export type { ReviewCardStore } from './application/ports/review-card-store.port';
export type { ScheduledReview, Scheduler } from './application/ports/scheduler.port';
export { makeRebuildCards, type RebuildCardsDeps } from './application/rebuild-cards.use-case';
export type { DueObjective } from './domain/due-queue';
export type { ForecastDay } from './domain/forecast';
export type { Rating } from './domain/rating';
export type { ReviewCard } from './domain/review-card';
