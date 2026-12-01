import { describe, expect, it } from 'vitest';
import type { ExerciseId, ObjectiveId } from '#lib/shared/kernel/ids';
import {
	chooseTarget,
	isStruggling,
	REINFORCE_AFTER_FAILS,
	weakestPrerequisite
} from '../../domain/learn-target';
import {
	completedSteps,
	currentStep,
	isFinished,
	questionProgress,
	type StudySession,
	seenExercises,
	startSessionState,
	withOutcome
} from '../../domain/session';
import type { SessionPlan } from '../../domain/session-plan';
import { calibrationVerdict, levelChanges, tallyAnswers } from '../../domain/session-summary';

const oid = (id: string) => id as ObjectiveId;
const eid = (id: string) => id as ExerciseId;

const plan: SessionPlan = {
	minutes: 10,
	steps: [
		{ phase: 'claim', kind: 'exercise', objectiveId: oid('a'), context: 'review' },
		{ phase: 'learn', kind: 'explanation', objectiveId: oid('b') },
		{ phase: 'learn', kind: 'exercise', objectiveId: oid('b'), context: 'practice' }
	]
};

function answer(session: StudySession, correct: boolean, confidence: 1 | 2 | 3, id: string) {
	const step = currentStep(session);
	if (!step) throw new Error('sin paso');
	return withOutcome(session, {
		kind: 'answered',
		step,
		exerciseId: eid(id),
		correct,
		confidence,
		hintsUsed: 0
	});
}

describe('sesión en curso', () => {
	it('cuenta solo las preguntas y descuenta las salteadas del total', () => {
		const start = startSessionState('s1', '2026-12-01T10:00:00.000Z', plan);
		expect(questionProgress(start)).toEqual({ done: 0, total: 2 });
		const skipped = withOutcome(start, { kind: 'skipped', step: plan.steps[0]! });
		const read = withOutcome(skipped, { kind: 'read', step: plan.steps[1]! });
		expect(questionProgress(read)).toEqual({ done: 0, total: 1 });
		expect(questionProgress(answer(read, true, 2, 'e1'))).toEqual({ done: 1, total: 1 });
	});

	it('avanza paso a paso hasta terminar sin modificar la sesión anterior', () => {
		const start = startSessionState('s1', '2026-12-01T10:00:00.000Z', plan);
		const first = answer(start, true, 2, 'e1');
		expect(start.outcomes).toHaveLength(0);
		expect(currentStep(first)).toMatchObject({ kind: 'explanation' });

		const second = withOutcome(first, { kind: 'read', step: plan.steps[1] as never });
		const third = withOutcome(second, { kind: 'skipped', step: plan.steps[2] as never });
		expect(isFinished(third)).toBe(true);
		expect(completedSteps(third)).toBe(2);
		expect(seenExercises(third)).toEqual([eid('e1')]);
	});

	it('rechaza un resultado que no corresponde al paso actual', () => {
		const start = startSessionState('s1', '2026-12-01T10:00:00.000Z', plan);
		expect(() => withOutcome(start, { kind: 'read', step: plan.steps[1] as never })).toThrow();
	});

	it('el resumen cuenta aciertos, espejismos y respuestas por confianza', () => {
		let session = startSessionState('s1', '2026-12-01T10:00:00.000Z', {
			minutes: 10,
			steps: Array.from({ length: 3 }, () => ({
				phase: 'challenge' as const,
				kind: 'exercise' as const,
				objectiveId: oid('a'),
				context: 'challenge' as const
			}))
		});
		session = answer(session, false, 3, 'e1');
		session = answer(session, true, 3, 'e2');
		session = answer(session, true, 1, 'e3');

		const tally = tallyAnswers(session);
		expect(tally).toMatchObject({ answered: 3, correct: 2, mirages: 1, recovered: 0 });
		expect(tally.byConfidence).toEqual([
			{ confidence: 1, answers: 1, correct: 1 },
			{ confidence: 2, answers: 0, correct: 0 },
			{ confidence: 3, answers: 2, correct: 1 }
		]);
	});
});

describe('calibración en palabras', () => {
	const bucket = (accuracy: number, expected: number) => ({ answers: 10, accuracy, expected });

	it('sin datos suficientes queda pendiente', () => {
		expect(calibrationVerdict({ status: 'insufficient-data', buckets: [] })).toBe('pending');
	});

	it('con puntaje alto, sabés lo que sabés', () => {
		expect(calibrationVerdict({ status: 'ok', score: 0.9, buckets: [] })).toBe('calibrated');
	});

	it('si acierta menos de lo que promete, es exceso de confianza; si más, falta', () => {
		const over = [bucket(0.5, 0.95), bucket(0.6, 0.7)];
		expect(calibrationVerdict({ status: 'ok', score: 0.6, buckets: over })).toBe('overconfident');
		const under = [bucket(0.9, 0.4), bucket(0.95, 0.7)];
		expect(calibrationVerdict({ status: 'ok', score: 0.6, buckets: under })).toBe('underconfident');
	});
});

describe('cambios de nivel', () => {
	it('lista solo los objetivos cuyo nivel cambió', () => {
		const before = new Map([
			[oid('a'), 'practicing'],
			[oid('b'), 'solid']
		]);
		const after = new Map([
			[oid('a'), 'solid'],
			[oid('b'), 'solid']
		]);
		expect(
			levelChanges(
				[oid('a'), oid('b')],
				(id) => before.get(id) ?? 'unseen',
				(id) => after.get(id) ?? 'unseen'
			)
		).toEqual([{ objectiveId: oid('a'), before: 'practicing', after: 'solid' }]);
	});
});

describe('objetivo a enseñar', () => {
	it('prefiere terminar lo empezado antes de abrir algo nuevo', () => {
		expect(
			chooseTarget([
				{ objectiveId: oid('nuevo'), started: false },
				{ objectiveId: oid('empezado'), started: true }
			])
		).toBe('empezado');
		expect(chooseTarget([{ objectiveId: oid('nuevo'), started: false }])).toBe('nuevo');
		expect(chooseTarget([])).toBeNull();
	});

	it('detecta fallos repetidos sin contar los sondeos', () => {
		const fail = (pretest = false) => ({ objectiveId: oid('a'), correct: false, pretest });
		const fails = Array.from({ length: REINFORCE_AFTER_FAILS }, () => fail());
		expect(isStruggling(fails, oid('a'))).toBe(true);
		expect(isStruggling([...fails.slice(1), fail(true)], oid('a'))).toBe(false);
		expect(
			isStruggling([...fails, { objectiveId: oid('a'), correct: true, pretest: false }], oid('a'))
		).toBe(false);
	});

	it('elige el prerrequisito más débil y, ante empate, el más cercano al objetivo', () => {
		expect(
			weakestPrerequisite([
				{ objectiveId: oid('base'), rank: 2 },
				{ objectiveId: oid('medio'), rank: 3 },
				{ objectiveId: oid('cerca'), rank: 2 }
			])
		).toBe('cerca');
		expect(weakestPrerequisite([])).toBeNull();
	});
});
