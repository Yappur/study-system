import type { MasteryLevel, SessionId } from '#lib/modules/progress';
import type { Clock } from '#lib/shared/kernel/clock';
import type { IdGenerator } from '#lib/shared/kernel/id-generator';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { type StudySession, startSessionState } from '../domain/session';
import type { SessionPlan } from '../domain/session-plan';
import type { GetMasteryMap, RecordEvent } from './study-deps';

export interface StartSessionDeps {
	record: RecordEvent;
	getMasteryMap: GetMasteryMap;
	ids: IdGenerator;
	clock: Clock;
}

/** Una sesión en curso más la foto del dominio al empezar, para el resumen final. */
export interface ActiveSession {
	state: StudySession;
	levelsBefore: ReadonlyMap<ObjectiveId, MasteryLevel>;
}

export function makeStartSession(deps: StartSessionDeps) {
	return async function startSession(plan: SessionPlan): Promise<ActiveSession> {
		const sessionId = deps.ids.next() as string as SessionId;
		const mastery = await deps.getMasteryMap();
		await deps.record({
			type: 'SessionStarted',
			payload: { sessionId, plannedMinutes: plan.minutes }
		});
		return {
			state: startSessionState(sessionId, deps.clock.now().toISOString(), plan),
			levelsBefore: new Map([...mastery].map(([id, m]) => [id, m.level]))
		};
	};
}
