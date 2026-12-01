import type {
	ContentError,
	makeGetTerritory,
	makeGetUnlockedObjectives
} from '#lib/modules/knowledge';
import {
	isAtLeast,
	type MasteryLevel,
	type makeGetMasteryMap,
	type makeReadJournal
} from '#lib/modules/progress';
import type { makeGetFadingObjectives } from '#lib/modules/review';
import type { Clock } from '#lib/shared/kernel/clock';
import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import { ok, type Result } from '#lib/shared/kernel/result';
import { layoutMap, type PlacedNode } from '../domain/map-layout';
import { type NodeState, nodeState } from '../domain/node-state';

export interface GetTerritoryViewDeps {
	clock: Clock;
	getTerritory: ReturnType<typeof makeGetTerritory>;
	getUnlockedObjectives: ReturnType<typeof makeGetUnlockedObjectives>;
	getMasteryMap: ReturnType<typeof makeGetMasteryMap>;
	getFadingObjectives: ReturnType<typeof makeGetFadingObjectives>;
	readJournal: ReturnType<typeof makeReadJournal>;
}

export interface MapNode extends PlacedNode {
	statement: string;
	conceptTitle: string;
	level: MasteryLevel;
	state: NodeState;
	isGoal: boolean;
}

export interface TerritoryView {
	territory: { id: TerritoryId; title: string; summary: string };
	nodes: MapNode[];
	width: number;
	height: number;
}

/** Combina la estructura (knowledge), el dominio (progress) y la retención (review). Solo lee. */
export function makeGetTerritoryView(deps: GetTerritoryViewDeps) {
	return async function getTerritoryView(
		territoryId: TerritoryId
	): Promise<Result<TerritoryView, ContentError>> {
		const territory = await deps.getTerritory(territoryId);
		if (!territory.ok) return territory;
		const t = territory.value;

		const [mastery, fading, journal] = await Promise.all([
			deps.getMasteryMap(),
			deps.getFadingObjectives(deps.clock.now()),
			deps.readJournal()
		]);
		const level = (id: ObjectiveId): MasteryLevel => mastery.get(id)?.level ?? 'unseen';
		const solid = new Set(
			[...mastery.values()].filter((m) => isAtLeast(m.level, 'solid')).map((m) => m.objectiveId)
		);
		const unlocked = await deps.getUnlockedObjectives(territoryId, solid);
		if (!unlocked.ok) return unlocked;
		const open = new Set(unlocked.value.map((o) => o.id));
		const eroding = new Set(fading.map((f) => f.objectiveId));

		let goal: ObjectiveId | undefined;
		for (const event of journal) {
			if (event.type === 'GoalSet' && event.payload.territoryId === territoryId) {
				goal = event.payload.objectiveId;
			}
		}

		const objectives = t.objectives.filter((o) => !o.deprecated);
		const layout = layoutMap({
			objectives: objectives.map((o) => o.id),
			edges: t.prerequisites.map((p) => ({
				from: p.from,
				to: p.to,
				required: p.strength === 'required'
			}))
		});
		const byId = new Map(objectives.map((o) => [o.id, o]));
		const conceptTitle = new Map(t.concepts.map((c) => [c.id, c.title]));

		const nodes = layout.nodes.map((node): MapNode => {
			const objective = byId.get(node.objectiveId);
			return {
				...node,
				statement: objective?.statement ?? node.objectiveId,
				conceptTitle: conceptTitle.get(objective?.conceptId ?? '') ?? '',
				level: level(node.objectiveId),
				state: nodeState({
					level: level(node.objectiveId),
					unlocked: open.has(node.objectiveId),
					fading: eroding.has(node.objectiveId)
				}),
				isGoal: node.objectiveId === goal
			};
		});

		return ok({
			territory: { id: t.id, title: t.title, summary: t.summary },
			nodes,
			width: layout.width,
			height: layout.height
		});
	};
}
