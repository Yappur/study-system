import type {
	ContentError,
	makeGetTerritory,
	makeGetUnlockedObjectives,
	TerritoryCategory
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
import { layoutHexMap, type Point, zoneDepths } from '../domain/hex-layout';
import { type NodeState, nodeState, zoneState } from '../domain/node-state';
import { type ZoneTier, zoneTier } from '../domain/zone-height';

export interface GetTerritoryViewDeps {
	clock: Clock;
	getTerritory: ReturnType<typeof makeGetTerritory>;
	getUnlockedObjectives: ReturnType<typeof makeGetUnlockedObjectives>;
	getMasteryMap: ReturnType<typeof makeGetMasteryMap>;
	getFadingObjectives: ReturnType<typeof makeGetFadingObjectives>;
	readJournal: ReturnType<typeof makeReadJournal>;
}

/** Un prerrequisito de la zona, con si ya está conquistado (la tarjeta muestra «Necesitás: …»). */
export interface ZoneNeed {
	conceptId: string;
	title: string;
	done: boolean;
}

/** Una zona del mapa: un concepto del territorio. */
export interface MapZone extends Point {
	conceptId: string;
	title: string;
	state: NodeState;
	/** Conquistada y con todos sus objetivos dominados: el terreno más alto del mapa 3D. */
	mastered: boolean;
	/** Altura en el mapa 3D, de 1 (base) a 4 (cumbre): ver `zone-height.ts`. */
	tier: ZoneTier;
	objectives: ObjectiveId[];
	needs: ZoneNeed[];
}

export interface TerritoryView {
	territory: { id: TerritoryId; title: string; summary: string; category?: TerritoryCategory };
	zones: MapZone[];
	/** Todos los hexágonos visibles, para la grilla del mar sin cartografiar. */
	cells: Point[];
	width: number;
	height: number;
	/** Donde se para el compañero: la zona de la meta, si no la primera en curso o por explorar. */
	currentZone: string | null;
	/** La bandera: la primera zona conquistada. */
	flagZone: string | null;
	count: Record<NodeState, number>;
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
		const zoneOf = new Map(objectives.map((o) => [o.id, o.conceptId]));
		const concepts = t.concepts.filter((c) => objectives.some((o) => o.conceptId === c.id));
		const depth = zoneDepths({ zoneOf, edges: t.prerequisites });
		const maxDepth = Math.max(0, ...depth.values());
		const layout = layoutHexMap({ zones: concepts.map((c) => c.id), depth });

		const objectiveState = (id: ObjectiveId) =>
			nodeState({ level: level(id), unlocked: open.has(id), fading: eroding.has(id) });
		const state = new Map(
			concepts.map((c) => [
				c.id,
				zoneState(objectives.filter((o) => o.conceptId === c.id).map((o) => objectiveState(o.id)))
			])
		);
		const title = new Map(concepts.map((c) => [c.id, c.title]));

		const zones = concepts.map((c): MapZone => {
			const own = objectives.filter((o) => o.conceptId === c.id).map((o) => o.id);
			const needs = new Set(
				t.prerequisites
					.filter((p) => p.strength === 'required' && own.includes(p.to))
					.map((p) => zoneOf.get(p.from))
					.filter((z): z is string => z !== undefined && z !== c.id)
			);
			return {
				...(layout.positions.get(c.id) ?? { x: 0, y: 0 }),
				conceptId: c.id,
				title: c.title,
				state: state.get(c.id) ?? 'fog',
				mastered: state.get(c.id) === 'conquered' && own.every((id) => level(id) === 'mastered'),
				tier: zoneTier({
					kinds: objectives.filter((o) => o.conceptId === c.id).map((o) => o.level),
					depth: depth.get(c.id) ?? 0,
					maxDepth
				}),
				objectives: own,
				needs: [...needs].map((id) => ({
					conceptId: id,
					title: title.get(id) ?? id,
					done: state.get(id) === 'conquered' || state.get(id) === 'eroding'
				}))
			};
		});

		const fromRoots = [...zones].sort((a, b) => b.y - a.y || a.x - b.x);
		const goalZone = goal ? zoneOf.get(goal) : undefined;
		const currentZone =
			goalZone ??
			fromRoots.find((z) => z.state === 'progress')?.conceptId ??
			fromRoots.find((z) => z.state === 'open')?.conceptId ??
			null;
		const flagZone =
			fromRoots.find((z) => z.state === 'conquered' || z.state === 'eroding')?.conceptId ?? null;

		const count: Record<NodeState, number> = {
			fog: 0,
			open: 0,
			progress: 0,
			conquered: 0,
			eroding: 0
		};
		for (const z of zones) count[z.state]++;

		return ok({
			territory: { id: t.id, title: t.title, summary: t.summary, category: t.category },
			zones,
			cells: layout.cells,
			width: layout.width,
			height: layout.height,
			currentZone,
			flagZone,
			count
		});
	};
}
