import { describe, expect, it } from 'vitest';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { seededRandomSource } from '#lib/shared/kernel/random-source';
import {
	CHALLENGE_EXERCISES,
	interleave,
	type LearnTarget,
	type PlanInput,
	planSession,
	stepMinutes
} from '../../domain/session-plan';

const oid = (id: string) => id as ObjectiveId;
const ids = (...list: string[]) => list.map(oid);

const newTarget: LearnTarget = {
	objectiveId: oid('nuevo'),
	unseen: true,
	needsExplanation: true,
	selfExplanationPending: true
};

function plan(input: Partial<PlanInput>, seed = 1) {
	return planSession(
		{ minutes: 20, due: [], mirages: [], target: null, practiced: [], ...input },
		seededRandomSource(seed)
	);
}

const phases = (p: ReturnType<typeof plan>) => p.steps.map((s) => s.phase);
const total = (p: ReturnType<typeof plan>) => p.steps.reduce((sum, s) => sum + stepMinutes(s), 0);

describe('planSession', () => {
	it('ordena las fases: reclamar, sondear, aprender y desafío mixto', () => {
		const p = plan({ due: ids('a'), target: newTarget, practiced: ids('a', 'b') });
		const order = [...new Set(phases(p))];
		expect(order).toEqual(['claim', 'probe', 'learn', 'challenge']);
	});

	it('pone los espejismos primero al reclamar, aunque no estén vencidos', () => {
		const p = plan({ due: ids('a', 'b'), mirages: ids('m', 'b') });
		const claimed = p.steps.filter((s) => s.phase === 'claim').map((s) => s.objectiveId);
		expect(claimed).toEqual(ids('m', 'b', 'a'));
	});

	it('reclamar ocupa como máximo la mitad del tiempo', () => {
		const due = ids(...Array.from({ length: 30 }, (_, i) => `o${i}`));
		const p = plan({ minutes: 10, due });
		expect(p.steps.filter((s) => s.phase === 'claim')).toHaveLength(5);
	});

	it('un objetivo nuevo recibe sondeo, explicación, práctica guiada y explicación libre', () => {
		const p = plan({ minutes: 20, target: newTarget });
		expect(p.steps.map((s) => `${s.phase}:${s.kind}`)).toEqual([
			'probe:exercise',
			'probe:exercise',
			'probe:exercise',
			'learn:explanation',
			'learn:exercise',
			'learn:exercise',
			'learn:exercise',
			'learn:self-explanation'
		]);
		expect(
			p.steps
				.filter((s) => s.phase === 'probe')
				.every((s) => 'context' in s && s.context === 'pretest')
		).toBe(true);
	});

	it('un objetivo ya practicado no repite el sondeo ni la explicación', () => {
		const p = plan({
			target: {
				objectiveId: oid('x'),
				unseen: false,
				needsExplanation: false,
				selfExplanationPending: false
			}
		});
		expect(p.steps.map((s) => s.kind)).toEqual(['exercise', 'exercise', 'exercise']);
		expect(p.steps.every((s) => s.phase === 'learn')).toBe(true);
	});

	it('no planifica desafío mixto con un solo objetivo practicado', () => {
		const p = plan({ practiced: ids('a') });
		expect(phases(p)).not.toContain('challenge');
	});

	it('el desafío tiene entre 3 y 5 ejercicios y crece con el tiempo que sobra', () => {
		const short = plan({ minutes: 10, target: newTarget, practiced: ids('a', 'b') });
		const long = plan({ minutes: 30, practiced: ids('a', 'b', 'c') });
		const count = (p: ReturnType<typeof plan>) => phases(p).filter((x) => x === 'challenge').length;
		expect(count(short)).toBe(CHALLENGE_EXERCISES.min);
		expect(count(long)).toBe(CHALLENGE_EXERCISES.max);
	});

	it('nunca planifica más minutos que la duración elegida', () => {
		for (const minutes of [10, 20, 30]) {
			const p = plan({
				minutes,
				due: ids('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'),
				mirages: ids('m'),
				target: newTarget,
				practiced: ids('a', 'b', 'c')
			});
			expect(total(p)).toBeLessThanOrEqual(minutes);
		}
	});

	it('con la misma semilla produce el mismo plan', () => {
		const input = { practiced: ids('a', 'b', 'c'), target: newTarget };
		expect(plan(input, 5)).toEqual(plan(input, 5));
	});
});

describe('interleave', () => {
	it('nunca repite el mismo objetivo dos veces seguidas', () => {
		for (let seed = 0; seed < 10; seed++) {
			const order = interleave(ids('a', 'b', 'c'), 5, seededRandomSource(seed));
			expect(order).toHaveLength(5);
			for (let i = 1; i < order.length; i++) expect(order[i]).not.toBe(order[i - 1]);
		}
	});

	it('sin objetivos no devuelve nada', () => {
		expect(interleave([], 4, seededRandomSource(1))).toEqual([]);
	});
});
