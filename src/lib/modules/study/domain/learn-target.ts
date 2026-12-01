import type { ObjectiveId } from '#lib/shared/kernel/ids';

// Qué objetivo enseña la sesión. El dominio de study no conoce la escalera de progress: recibe
// los candidatos ya filtrados (desbloqueados y por debajo de `solid`) en el orden de la ruta.

export interface TargetCandidate {
	objectiveId: ObjectiveId;
	/** Ya tuvo algún evento (sondeo, explicación o práctica). */
	started: boolean;
}

/** Primero se termina lo empezado; si no hay nada empezado, el próximo de la ruta. */
export function chooseTarget(candidates: readonly TargetCandidate[]): ObjectiveId | null {
	const started = candidates.find((c) => c.started);
	return (started ?? candidates[0])?.objectiveId ?? null;
}

/** Fallos seguidos (sin contar sondeos) que llevan a reforzar un prerrequisito (pedagogy.md, 8). */
export const REINFORCE_AFTER_FAILS = 3;

export interface AnswerTrace {
	objectiveId: ObjectiveId;
	correct: boolean;
	pretest: boolean;
}

/** Si las últimas respuestas del objetivo fueron todas incorrectas. `answers` va en orden. */
export function isStruggling(answers: readonly AnswerTrace[], objectiveId: ObjectiveId): boolean {
	const recent = answers
		.filter((a) => a.objectiveId === objectiveId && !a.pretest)
		.slice(-REINFORCE_AFTER_FAILS);
	return recent.length === REINFORCE_AFTER_FAILS && recent.every((a) => !a.correct);
}

export interface PrerequisiteStanding {
	objectiveId: ObjectiveId;
	/** Posición en la escalera de dominio: más bajo = más débil. */
	rank: number;
}

/**
 * El prerrequisito más débil. `prerequisites` viene en el orden del camino (de la base al
 * objetivo); ante un empate gana el más cercano al objetivo, que es el que más lo afecta.
 */
export function weakestPrerequisite(
	prerequisites: readonly PrerequisiteStanding[]
): ObjectiveId | null {
	let weakest: PrerequisiteStanding | undefined;
	for (const p of prerequisites) if (!weakest || p.rank <= weakest.rank) weakest = p;
	return weakest?.objectiveId ?? null;
}
