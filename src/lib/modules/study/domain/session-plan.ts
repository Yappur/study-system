import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { RandomSource } from '#lib/shared/kernel/random-source';

// Planificador de la sesión diaria (modules.md → «Sesión diaria»): reclamar, sondear, aprender y
// desafío mixto. Es determinista: el azar entra por RandomSource y el resto son datos.

export const SESSION_DURATIONS = [10, 20, 30] as const;
export const DEFAULT_SESSION_MINUTES = 10;

/** Minutos estimados por paso. Son estimaciones para repartir el tiempo, no límites. */
export const EXERCISE_MINUTES = 1;
export const EXPLANATION_MINUTES = 2;
export const SELF_EXPLANATION_MINUTES = 3;

/** Reclamar repasos no puede comerse más de la mitad de la sesión. */
export const CLAIM_MAX_SHARE = 0.5;
/** Sondeo antes de un objetivo nuevo (pedagogy.md, principio 4). */
export const PROBE_QUESTIONS = { min: 2, max: 3 } as const;
/** Práctica guiada con pistas después de la explicación. */
export const GUIDED_PRACTICE_EXERCISES = 3;
/** Desafío mixto (pedagogy.md, principio 3). */
export const CHALLENGE_EXERCISES = { min: 3, max: 5 } as const;
/** Intercalar exige al menos dos objetivos distintos; con uno solo sería práctica en bloque. */
export const CHALLENGE_MIN_OBJECTIVES = 2;

export type SessionPhase = 'claim' | 'probe' | 'learn' | 'challenge';

export type PlannedStep =
	| { phase: 'claim'; kind: 'exercise'; objectiveId: ObjectiveId; context: 'review' }
	| { phase: 'probe'; kind: 'exercise'; objectiveId: ObjectiveId; context: 'pretest' }
	| { phase: 'learn'; kind: 'explanation'; objectiveId: ObjectiveId }
	| { phase: 'learn'; kind: 'exercise'; objectiveId: ObjectiveId; context: 'practice' }
	| { phase: 'learn'; kind: 'self-explanation'; objectiveId: ObjectiveId }
	| { phase: 'challenge'; kind: 'exercise'; objectiveId: ObjectiveId; context: 'challenge' };

/** El objetivo que la sesión enseña, con lo que el planificador necesita saber de él. */
export interface LearnTarget {
	objectiveId: ObjectiveId;
	/** Sin eventos todavía: recibe sondeo y explicación. */
	unseen: boolean;
	/** Ya tuvo sondeo o explicación, pero no practicó: recibe la explicación. */
	needsExplanation: boolean;
	/** Tiene checklist y todavía no aprobó la explicación libre. */
	selfExplanationPending: boolean;
}

export interface PlanInput {
	minutes: number;
	/** Vencidos según review, del más atrasado al más reciente. */
	due: readonly ObjectiveId[];
	/** Con un espejismo pendiente: van primero aunque no estén vencidos. */
	mirages: readonly ObjectiveId[];
	target: LearnTarget | null;
	/** Objetivos ya practicados, candidatos al desafío mixto. */
	practiced: readonly ObjectiveId[];
}

export interface SessionPlan {
	minutes: number;
	steps: PlannedStep[];
}

export function stepMinutes(step: PlannedStep): number {
	if (step.kind === 'explanation') return EXPLANATION_MINUTES;
	if (step.kind === 'self-explanation') return SELF_EXPLANATION_MINUTES;
	return EXERCISE_MINUTES;
}

export function planSession(input: PlanInput, random: RandomSource): SessionPlan {
	let left = input.minutes;
	const fits = (minutes: number) => minutes <= left;

	const claimCap = Math.floor((input.minutes * CLAIM_MAX_SHARE) / EXERCISE_MINUTES);
	const claim = unique([...input.mirages, ...input.due])
		.slice(0, claimCap)
		.map((objectiveId) => ({
			phase: 'claim' as const,
			kind: 'exercise' as const,
			objectiveId,
			context: 'review' as const
		}));
	left -= claim.length * EXERCISE_MINUTES;

	// El desafío se reserva antes de aprender para que una sesión corta no lo pierda.
	const challengePool = unique(input.practiced);
	const canChallenge = challengePool.length >= CHALLENGE_MIN_OBJECTIVES;
	let challengeCount = canChallenge
		? Math.min(CHALLENGE_EXERCISES.min, Math.floor(left / EXERCISE_MINUTES))
		: 0;
	if (challengeCount < CHALLENGE_EXERCISES.min) challengeCount = 0;
	left -= challengeCount * EXERCISE_MINUTES;

	const probe: PlannedStep[] = [];
	const learn: PlannedStep[] = [];
	const target = input.target;
	if (target) {
		const id = target.objectiveId;
		if (target.unseen) {
			// Tres preguntas si después queda lugar para la explicación y algo de práctica.
			const roomy = fits(
				PROBE_QUESTIONS.max * EXERCISE_MINUTES + EXPLANATION_MINUTES + EXERCISE_MINUTES
			);
			const count = Math.min(
				roomy ? PROBE_QUESTIONS.max : PROBE_QUESTIONS.min,
				Math.floor(left / EXERCISE_MINUTES)
			);
			for (let i = 0; i < count; i++) {
				probe.push({ phase: 'probe', kind: 'exercise', objectiveId: id, context: 'pretest' });
			}
			left -= count * EXERCISE_MINUTES;
		}
		if ((target.unseen || target.needsExplanation) && fits(EXPLANATION_MINUTES)) {
			learn.push({ phase: 'learn', kind: 'explanation', objectiveId: id });
			left -= EXPLANATION_MINUTES;
		}
		const reserveSelf =
			target.selfExplanationPending && fits(SELF_EXPLANATION_MINUTES + EXERCISE_MINUTES)
				? SELF_EXPLANATION_MINUTES
				: 0;
		const guided = Math.min(
			GUIDED_PRACTICE_EXERCISES,
			Math.floor((left - reserveSelf) / EXERCISE_MINUTES)
		);
		for (let i = 0; i < guided; i++) {
			learn.push({ phase: 'learn', kind: 'exercise', objectiveId: id, context: 'practice' });
		}
		left -= guided * EXERCISE_MINUTES;
		if (reserveSelf > 0) {
			learn.push({ phase: 'learn', kind: 'self-explanation', objectiveId: id });
			left -= reserveSelf;
		}
	}

	// El tiempo que sobra alarga el desafío hasta su máximo.
	if (challengeCount > 0) {
		const extra = Math.min(
			CHALLENGE_EXERCISES.max - challengeCount,
			Math.floor(left / EXERCISE_MINUTES)
		);
		challengeCount += extra;
	}

	const challenge = interleave(challengePool, challengeCount, random).map((objectiveId) => ({
		phase: 'challenge' as const,
		kind: 'exercise' as const,
		objectiveId,
		context: 'challenge' as const
	}));

	return { minutes: input.minutes, steps: [...claim, ...probe, ...learn, ...challenge] };
}

/**
 * Orden intercalado: baraja los objetivos y los recorre en ronda, así nunca se repite el mismo
 * objetivo dos veces seguidas y no hay pistas de a qué tema pertenece cada problema.
 */
export function interleave(
	pool: readonly ObjectiveId[],
	count: number,
	random: RandomSource
): ObjectiveId[] {
	if (pool.length === 0) return [];
	const shuffled = shuffle(pool, random);
	return Array.from({ length: count }, (_, i) => shuffled[i % shuffled.length] as ObjectiveId);
}

function shuffle<T>(list: readonly T[], random: RandomSource): T[] {
	const copy = [...list];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(random.next() * (i + 1));
		[copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
	}
	return copy;
}

function unique<T>(list: readonly T[]): T[] {
	return [...new Set(list)];
}
