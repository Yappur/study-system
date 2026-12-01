import type { ObjectiveId } from '#lib/shared/kernel/ids';

// Diagnóstico inicial adaptativo (pedagogy.md → «Diagnóstico inicial»). Recorre el grafo de
// prerrequisitos obligatorios: un acierto supone sabidos todos los prerrequisitos del objetivo y
// un fallo supone no sabido todo lo que depende de él, así que cada pregunta resuelve varios
// objetivos. Es determinista: el mismo grafo y las mismas respuestas dan las mismas preguntas.

/** Tope de preguntas respondidas: el diagnóstico tiene que ser corto. */
export const DIAGNOSTIC_MAX_QUESTIONS = 15;

/** Misma forma que el `RequiredGraph` de knowledge (el dominio no importa módulos). */
export interface DiagnosticGraph {
	objectives: readonly ObjectiveId[];
	requires: ReadonlyMap<ObjectiveId, readonly ObjectiveId[]>;
}

/**
 * `known` y `unknown` pueden venir de una respuesta o deducirse del grafo. `skipped`: el objetivo
 * no tenía un ejercicio para preguntar.
 */
export type Verdict = 'pending' | 'known' | 'unknown' | 'skipped';

export interface DiagnosticAnswer {
	objectiveId: ObjectiveId;
	/** Acierto que cuenta como evidencia (`isDiagnosticPass` de progress). */
	passed: boolean;
}

export interface DiagnosticState {
	graph: DiagnosticGraph;
	verdicts: ReadonlyMap<ObjectiveId, Verdict>;
	answers: readonly DiagnosticAnswer[];
}

export function startDiagnosticState(graph: DiagnosticGraph): DiagnosticState {
	return {
		graph,
		verdicts: new Map(graph.objectives.map((id) => [id, 'pending'] as const)),
		answers: []
	};
}

export function isDiagnosticFinished(state: DiagnosticState): boolean {
	return nextObjective(state) === null;
}

/**
 * Próximo objetivo a preguntar, o null si terminó (tope alcanzado o nada pendiente).
 *
 * Cada candidato se puntúa por cuántos objetivos resuelve en el peor caso: si acierta resuelve
 * sus prerrequisitos pendientes y él mismo; si falla, lo que depende de él y él mismo. Gana el
 * mínimo más alto, que es el objetivo intermedio de la parte pendiente del grafo.
 *
 * Los candidatos siguen la última respuesta: después de un acierto, los objetivos que dependen
 * de ese (más avanzados); después de un fallo, sus prerrequisitos. Si en esa dirección no queda
 * nada pendiente, se elige en todo el grafo (por ejemplo, otra rama). En una cadena esto es una
 * búsqueda binaria.
 */
export function nextObjective(state: DiagnosticState): ObjectiveId | null {
	if (state.answers.length >= DIAGNOSTIC_MAX_QUESTIONS) return null;
	const pending = state.graph.objectives.filter((id) => state.verdicts.get(id) === 'pending');
	if (pending.length === 0) return null;

	const last = state.answers.at(-1);
	const toward = last
		? last.passed
			? descendants(state.graph, last.objectiveId)
			: ancestors(state.graph, last.objectiveId)
		: null;
	const directed = toward ? pending.filter((id) => toward.has(id)) : [];
	const candidates = directed.length > 0 ? directed : pending;

	const isPending = (id: ObjectiveId) => state.verdicts.get(id) === 'pending';
	let best: { id: ObjectiveId; worst: number; total: number } | null = null;
	for (const id of candidates) {
		const onPass = 1 + count(ancestors(state.graph, id), isPending);
		const onFail = 1 + count(descendants(state.graph, id), isPending);
		const score = { id, worst: Math.min(onPass, onFail), total: onPass + onFail };
		// Desempate: más objetivos resueltos en total y después el id, para que sea determinista.
		if (
			!best ||
			score.worst > best.worst ||
			(score.worst === best.worst &&
				(score.total > best.total || (score.total === best.total && id < best.id)))
		) {
			best = score;
		}
	}
	return best?.id ?? null;
}

/** Registra una respuesta y deduce lo que se puede del grafo. */
export function withAnswer(
	state: DiagnosticState,
	objectiveId: ObjectiveId,
	passed: boolean
): DiagnosticState {
	assertPending(state, objectiveId);
	const verdicts = new Map(state.verdicts);
	const verdict: Verdict = passed ? 'known' : 'unknown';
	verdicts.set(objectiveId, verdict);
	const implied = passed
		? ancestors(state.graph, objectiveId)
		: descendants(state.graph, objectiveId);
	for (const id of implied) if (verdicts.get(id) === 'pending') verdicts.set(id, verdict);
	return { ...state, verdicts, answers: [...state.answers, { objectiveId, passed }] };
}

/** El objetivo no tiene ejercicio para preguntar: se saltea sin contar como pregunta. */
export function withSkip(state: DiagnosticState, objectiveId: ObjectiveId): DiagnosticState {
	assertPending(state, objectiveId);
	const verdicts = new Map(state.verdicts);
	verdicts.set(objectiveId, 'skipped');
	return { ...state, verdicts };
}

/**
 * Prerrequisitos (directos e indirectos) de un objetivo acertado, que no se preguntaron. Se
 * registran como `introduced`: el acierto los supone, pero no hay evidencia propia de ellos.
 */
export function assumedPrerequisites(
	graph: DiagnosticGraph,
	answers: readonly DiagnosticAnswer[]
): ObjectiveId[] {
	const asked = new Set(answers.map((a) => a.objectiveId));
	const assumed = new Set<ObjectiveId>();
	for (const answer of answers) {
		if (!answer.passed) continue;
		for (const id of ancestors(graph, answer.objectiveId)) if (!asked.has(id)) assumed.add(id);
	}
	return graph.objectives.filter((id) => assumed.has(id));
}

/** Prerrequisitos obligatorios directos e indirectos. El grafo es acíclico (regla 4). */
function ancestors(graph: DiagnosticGraph, id: ObjectiveId): Set<ObjectiveId> {
	const found = new Set<ObjectiveId>();
	const visit = (current: ObjectiveId) => {
		for (const prerequisite of graph.requires.get(current) ?? []) {
			if (found.has(prerequisite)) continue;
			found.add(prerequisite);
			visit(prerequisite);
		}
	};
	visit(id);
	return found;
}

/** Objetivos que dependen de este, directa o indirectamente. */
function descendants(graph: DiagnosticGraph, id: ObjectiveId): Set<ObjectiveId> {
	const found = new Set<ObjectiveId>();
	const visit = (current: ObjectiveId) => {
		for (const [objective, prerequisites] of graph.requires) {
			if (found.has(objective) || !prerequisites.includes(current)) continue;
			found.add(objective);
			visit(objective);
		}
	};
	visit(id);
	return found;
}

function count(ids: ReadonlySet<ObjectiveId>, predicate: (id: ObjectiveId) => boolean): number {
	let total = 0;
	for (const id of ids) if (predicate(id)) total++;
	return total;
}

function assertPending(state: DiagnosticState, objectiveId: ObjectiveId): void {
	if (state.verdicts.get(objectiveId) !== 'pending') {
		throw new Error('El objetivo no está pendiente en el diagnóstico.');
	}
}
