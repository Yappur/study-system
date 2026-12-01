import type { ContentError } from '#lib/modules/knowledge';
import {
	type AnyJournalEvent,
	isAtLeast,
	MASTERY_LEVELS,
	type MasteryLevel
} from '#lib/modules/progress';
import type { Clock } from '#lib/shared/kernel/clock';
import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import type { RandomSource } from '#lib/shared/kernel/random-source';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import {
	type AnswerTrace,
	chooseTarget,
	isStruggling,
	weakestPrerequisite
} from '../domain/learn-target';
import { planSession as buildPlan, type SessionPlan } from '../domain/session-plan';
import type {
	GetDueObjectives,
	GetMasteryMap,
	GetObjective,
	GetPathTo,
	GetPendingMirages,
	GetUnlockedObjectives,
	ListTerritories,
	ReadJournal
} from './study-deps';

export interface PlanSessionDeps {
	clock: Clock;
	random: RandomSource;
	listTerritories: ListTerritories;
	getObjective: GetObjective;
	getUnlockedObjectives: GetUnlockedObjectives;
	getPathTo: GetPathTo;
	readJournal: ReadJournal;
	getMasteryMap: GetMasteryMap;
	getPendingMirages: GetPendingMirages;
	getDueObjectives: GetDueObjectives;
}

export interface PlanRequest {
	minutes: number;
	/** Objetivo de la ruta. Si se omite, el último `GoalSet` del diario. */
	goal?: { territoryId: TerritoryId; objectiveId?: ObjectiveId };
}

export interface PlannedSession {
	plan: SessionPlan;
	territoryId: TerritoryId;
	/** El objetivo que se aprende hoy, si hay alguno. */
	target: { objectiveId: ObjectiveId; statement: string } | null;
	/** Se cambió el objetivo por su prerrequisito más débil tras fallos repetidos. */
	reinforcement: { struggling: ObjectiveId; prerequisite: ObjectiveId } | null;
}

export type PlanSessionError = ContentError | 'no-territory';

export function makePlanSession(deps: PlanSessionDeps) {
	return async function planSession(
		request: PlanRequest
	): Promise<Result<PlannedSession, PlanSessionError>> {
		const journal = await deps.readJournal();
		const goal = request.goal ?? lastGoal(journal);

		const catalog = await deps.listTerritories();
		if (!catalog.ok) return catalog;
		const territoryId =
			catalog.value.find((entry) => entry.id === goal?.territoryId)?.id ?? catalog.value[0]?.id;
		if (!territoryId) return err('no-territory');

		const mastery = await deps.getMasteryMap();
		const level = (id: ObjectiveId): MasteryLevel => mastery.get(id)?.level ?? 'unseen';
		const solid = new Set(
			[...mastery.values()].filter((m) => isAtLeast(m.level, 'solid')).map((m) => m.objectiveId)
		);

		const unlocked = await deps.getUnlockedObjectives(territoryId, solid);
		if (!unlocked.ok) return unlocked;
		const open = unlocked.value.map((o) => o.id).filter((id) => !isAtLeast(level(id), 'solid'));

		let route = open;
		if (goal?.territoryId === territoryId && goal.objectiveId) {
			const path = await deps.getPathTo(goal.objectiveId);
			if (path.ok) {
				const onPath = path.value.map((o) => o.id).filter((id) => open.includes(id));
				// Con la meta ya alcanzada se sigue por el orden del territorio.
				if (onPath.length > 0) route = onPath;
			}
		}

		let targetId = chooseTarget(
			route.map((id) => ({ objectiveId: id, started: level(id) !== 'unseen' }))
		);
		let reinforcement: PlannedSession['reinforcement'] = null;
		if (targetId && isStruggling(answerTraces(journal), targetId)) {
			const path = await deps.getPathTo(targetId);
			const before = path.ok ? path.value.slice(0, -1) : [];
			const weakest = weakestPrerequisite(
				before.map((o) => ({ objectiveId: o.id, rank: MASTERY_LEVELS.indexOf(level(o.id)) }))
			);
			if (weakest) {
				reinforcement = { struggling: targetId, prerequisite: weakest };
				targetId = weakest;
			}
		}

		let target: PlannedSession['target'] = null;
		let learnTarget = null;
		if (targetId) {
			const details = await deps.getObjective(targetId);
			if (!details.ok) return details;
			target = { objectiveId: targetId, statement: details.value.objective.statement };
			learnTarget = {
				objectiveId: targetId,
				unseen: level(targetId) === 'unseen',
				needsExplanation: !explanationSeen(journal, targetId),
				selfExplanationPending:
					(details.value.objective.explainChecklist?.length ?? 0) > 0 &&
					!selfExplanationApproved(journal, targetId)
			};
		}

		const [due, mirages] = await Promise.all([
			deps.getDueObjectives(deps.clock.now()),
			deps.getPendingMirages()
		]);
		const plan = buildPlan(
			{
				minutes: request.minutes,
				due: due.map((d) => d.objectiveId),
				mirages: mirages.map((m) => m.objectiveId),
				target: learnTarget,
				practiced: [...mastery.values()]
					.filter((m) => isAtLeast(m.level, 'practicing'))
					.map((m) => m.objectiveId)
			},
			deps.random
		);

		return ok({ plan, territoryId, target, reinforcement });
	};
}

function lastGoal(journal: readonly AnyJournalEvent[]): PlanRequest['goal'] {
	for (let i = journal.length - 1; i >= 0; i--) {
		const event = journal[i];
		if (event?.type === 'GoalSet') return event.payload;
	}
	return undefined;
}

function answerTraces(journal: readonly AnyJournalEvent[]): AnswerTrace[] {
	return journal.flatMap((e) =>
		e.type === 'ExerciseAnswered'
			? [
					{
						objectiveId: e.payload.objectiveId,
						correct: e.payload.correct,
						pretest: e.payload.context === 'pretest'
					}
				]
			: []
	);
}

function explanationSeen(journal: readonly AnyJournalEvent[], id: ObjectiveId): boolean {
	return journal.some(
		(e) =>
			e.type === 'ObjectiveIntroduced' &&
			e.payload.objectiveId === id &&
			e.payload.via === 'explanation'
	);
}

function selfExplanationApproved(journal: readonly AnyJournalEvent[], id: ObjectiveId): boolean {
	return journal.some(
		(e) =>
			e.type === 'ExplanationSelfChecked' &&
			e.payload.objectiveId === id &&
			e.payload.totalItems > 0 &&
			e.payload.checkedItems === e.payload.totalItems
	);
}
