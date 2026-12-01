import type { Calibration, MasteryLevel, SessionId } from '#lib/modules/progress';
import type { Clock } from '#lib/shared/kernel/clock';
import { completedSteps, touchedObjectives } from '../domain/session';
import {
	type AnswerTally,
	type LevelChange,
	levelChanges,
	tallyAnswers
} from '../domain/session-summary';
import type { ActiveSession } from './start-session.use-case';
import type {
	GetCalibration,
	GetForecast,
	GetMasteryMap,
	GetObjective,
	RecordEvent
} from './study-deps';

export interface FinishSessionDeps {
	record: RecordEvent;
	getMasteryMap: GetMasteryMap;
	getCalibration: GetCalibration;
	getForecast: GetForecast;
	getObjective: GetObjective;
	clock: Clock;
}

/** Hasta dónde se busca el próximo repaso para el resumen. */
export const NEXT_REVIEW_HORIZON_DAYS = 60;

export interface SessionSummary {
	completedSteps: number;
	answers: AnswerTally;
	changes: (LevelChange<MasteryLevel> & { statement: string })[];
	/** Calibración acumulada: la de una sola sesión casi nunca llega al mínimo de respuestas. */
	calibration: Calibration;
	/** En cuántos días vence el próximo repaso (0 = hoy); null si no hay ninguno agendado. */
	nextReviewInDays: number | null;
}

export function makeFinishSession(deps: FinishSessionDeps) {
	return async function finishSession({
		state,
		levelsBefore
	}: ActiveSession): Promise<SessionSummary> {
		const steps = completedSteps(state);
		await deps.record({
			type: 'SessionCompleted',
			payload: { sessionId: state.sessionId as SessionId, completedSteps: steps }
		});

		const after = await deps.getMasteryMap();
		const raw = levelChanges<MasteryLevel>(
			touchedObjectives(state),
			(id) => levelsBefore.get(id) ?? 'unseen',
			(id) => after.get(id)?.level ?? 'unseen'
		);
		const changes = await Promise.all(
			raw.map(async (change) => {
				const details = await deps.getObjective(change.objectiveId);
				return {
					...change,
					statement: details.ok ? details.value.objective.statement : change.objectiveId
				};
			})
		);

		const forecast = await deps.getForecast(deps.clock.now(), NEXT_REVIEW_HORIZON_DAYS);
		return {
			completedSteps: steps,
			answers: tallyAnswers(state),
			changes,
			calibration: await deps.getCalibration(),
			nextReviewInDays: forecast.find((day) => day.count > 0)?.day ?? null
		};
	};
}
