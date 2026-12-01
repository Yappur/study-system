import { describe, expect, it } from 'vitest';
import { createTestCore, type TestCore } from '#lib/composition/testing';
import type { Confidence } from '#lib/modules/progress';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ActiveSession } from '../../application/start-session.use-case';
import { isFinished } from '../../domain/session';
import { CONVERTIR, GRADOS, RADIAN, TERRITORY, territory } from '../fixtures';

interface Policy {
	/** Responde bien salvo en estos objetivos. */
	wrongOn?: ObjectiveId[];
	confidence?: Confidence;
	checkAll?: boolean;
}

/** Recorre una sesión completa como lo haría la UI, contestando según `policy`. */
async function runSession(core: TestCore, minutes: number, policy: Policy = {}) {
	const planned = await core.study.planSession({ minutes });
	if (!planned.ok) throw new Error(planned.error);
	let active: ActiveSession = await core.study.startSession(planned.value.plan);
	const kinds: string[] = [];

	while (!isFinished(active.state)) {
		const prepared = await core.study.prepareStep(active.state);
		if (!prepared.ok) throw new Error(prepared.error);
		const step = prepared.value;
		kinds.push(`${step.step.phase}:${step.kind}`);

		let submitted: ReturnType<TestCore['study']['submitStep']>;
		if (step.kind === 'skip') {
			submitted = core.study.submitStep(active.state, step, { kind: 'skip' });
		} else if (step.kind === 'explanation') {
			submitted = core.study.submitStep(active.state, step, { kind: 'read' });
		} else if (step.item.exercise.type === 'explain') {
			const total = step.item.checklist?.length ?? 0;
			submitted = core.study.submitStep(active.state, step, {
				kind: 'self-check',
				checkedItems: policy.checkAll === false ? 0 : total
			});
		} else {
			const wrong = policy.wrongOn?.includes(step.step.objectiveId) ?? false;
			submitted = core.study.submitStep(active.state, step, {
				kind: 'answer',
				answer: { type: 'single_choice', optionId: wrong ? 'mal' : 'bien' },
				confidence: policy.confidence ?? 2,
				hintsUsed: 0,
				durationMs: 5000
			});
		}
		await submitted.saved;
		active = { ...active, state: submitted.session };
	}
	const summary = await core.study.finishSession(active);
	return { planned: planned.value, kinds, summary, active };
}

const level = async (core: TestCore, id: ObjectiveId) => (await core.progress.getMastery(id)).level;

describe('sesión de estudio (study con el núcleo en memoria)', () => {
	it('un usuario nuevo sondea, lee la explicación y practica el primer objetivo de la ruta', async () => {
		const core = createTestCore({ territories: [territory] });
		const { planned, kinds, summary } = await runSession(core, 10);

		expect(planned.territoryId).toBe(TERRITORY);
		expect(planned.target?.objectiveId).toBe(GRADOS);
		expect(kinds[0]).toBe('probe:exercise');
		expect(kinds).toContain('learn:explanation');
		expect(kinds).toContain('learn:exercise');
		expect(await level(core, GRADOS)).toBe('practicing');
		expect(summary.changes).toEqual([
			expect.objectContaining({ objectiveId: GRADOS, before: 'unseen', after: 'practicing' })
		]);
		expect(summary.answers.correct).toBe(summary.answers.answered);
	});

	it('registra el inicio y el fin de la sesión con los pasos completados', async () => {
		const core = createTestCore({ territories: [territory] });
		const { summary, active } = await runSession(core, 10);
		const journal = await core.progress.readJournal();
		expect(journal[0]).toMatchObject({ type: 'SessionStarted', payload: { plannedMinutes: 10 } });
		expect(journal.at(-1)).toMatchObject({
			type: 'SessionCompleted',
			payload: { sessionId: active.state.sessionId, completedSteps: summary.completedSteps }
		});
		// Todas las respuestas llevan el id de la sesión: la escalera cuenta sesiones distintas.
		for (const event of journal) {
			if (event.type === 'ExerciseAnswered') {
				expect(event.payload.sessionId).toBe(active.state.sessionId);
			}
		}
	});

	it('no repite un ejercicio en la misma sesión mientras haya otros', async () => {
		const core = createTestCore({ territories: [territory] });
		await runSession(core, 10);
		const answered = (await core.progress.readJournal()).flatMap((e) =>
			e.type === 'ExerciseAnswered' ? [e.payload] : []
		);
		const probed = answered.filter((a) => a.context === 'pretest').map((a) => a.exerciseId);
		// El sondeo usó los dos ejercicios de pretest: la práctica arranca por el que falta.
		expect(new Set(probed).size).toBe(probed.length);
		expect(answered.find((a) => a.context === 'practice')?.exerciseId).toBe('grados-3');
	});

	it('dos sesiones en días distintos llevan el objetivo a solid y abren el siguiente', async () => {
		const core = createTestCore({ territories: [territory] });
		await runSession(core, 10);
		core.clock.advanceDays(1);
		const second = await runSession(core, 10);
		expect(second.planned.target?.objectiveId).toBe(GRADOS);
		expect(await level(core, GRADOS)).toBe('solid');

		core.clock.advanceDays(1);
		const third = await core.study.planSession({ minutes: 20 });
		expect(third.ok && third.value.target?.objectiveId).toBe(RADIAN);
	});

	it('la explicación libre aparece en objetivos con checklist y queda registrada', async () => {
		const core = createTestCore({ territories: [territory] });
		await runSession(core, 10);
		core.clock.advanceDays(1);
		await runSession(core, 10);
		core.clock.advanceDays(1);
		const { planned } = await runSession(core, 20);

		expect(planned.plan.steps.some((s) => s.kind === 'self-explanation')).toBe(true);
		const selfChecks = (await core.progress.readJournal()).filter(
			(e) => e.type === 'ExplanationSelfChecked'
		);
		expect(selfChecks).toEqual([
			expect.objectContaining({ payload: { objectiveId: RADIAN, checkedItems: 2, totalItems: 2 } })
		]);
		// Aprobada una vez, no se vuelve a planificar.
		const next = await core.study.planSession({ minutes: 30 });
		expect(next.ok && next.value.plan.steps.some((s) => s.kind === 'self-explanation')).toBe(false);
	});

	it('los espejismos van primero en la próxima sesión, aunque no estén vencidos', async () => {
		const core = createTestCore({ territories: [territory] });
		await runSession(core, 10, { wrongOn: [GRADOS], confidence: 3 });
		const next = await core.study.planSession({ minutes: 10 });
		expect(next.ok && next.value.plan.steps[0]).toMatchObject({
			phase: 'claim',
			objectiveId: GRADOS
		});
	});

	it('marca el espejismo al responder mal con confianza 3', async () => {
		const core = createTestCore({ territories: [territory] });
		const planned = await core.study.planSession({ minutes: 10 });
		if (!planned.ok) throw new Error(planned.error);
		const active = await core.study.startSession(planned.value.plan);
		const prepared = await core.study.prepareStep(active.state);
		if (!prepared.ok || prepared.value.kind !== 'exercise') throw new Error('sin ejercicio');

		const submitted = core.study.submitStep(active.state, prepared.value, {
			kind: 'answer',
			answer: { type: 'single_choice', optionId: 'mal' },
			confidence: 3,
			hintsUsed: 0,
			durationMs: 1000
		});
		expect(submitted.mirage).toBe(true);
		expect(submitted.check?.feedback).toMatchObject({ kind: 'misconception' });
		await submitted.saved;
	});

	it('tras fallos repetidos refuerza el prerrequisito más débil', async () => {
		const core = createTestCore({ territories: [territory] });
		// GRADOS a solid en dos sesiones, después RADIAN falla una y otra vez.
		await runSession(core, 10);
		core.clock.advanceDays(1);
		await runSession(core, 10);
		core.clock.advanceDays(1);
		// Las preguntas no se repiten en una sesión: con pocos ejercicios, los fallos llegan en dos.
		await runSession(core, 20, { wrongOn: [RADIAN] });
		core.clock.advanceDays(1);
		await runSession(core, 20, { wrongOn: [RADIAN] });

		const next = await core.study.planSession({ minutes: 10 });
		expect(next.ok && next.value.reinforcement).toEqual({
			struggling: RADIAN,
			prerequisite: GRADOS
		});
		expect(next.ok && next.value.target?.objectiveId).toBe(GRADOS);
	});

	it('sigue la meta fijada con GoalSet', async () => {
		const core = createTestCore({ territories: [territory] });
		await core.progress.record({
			type: 'GoalSet',
			payload: { territoryId: TERRITORY, objectiveId: CONVERTIR }
		});
		const planned = await core.study.planSession({ minutes: 10 });
		// El camino hacia la meta empieza por su prerrequisito más básico.
		expect(planned.ok && planned.value.target?.objectiveId).toBe(GRADOS);
	});

	it('sin territorios visibles devuelve no-territory', async () => {
		const core = createTestCore({ territories: [] });
		expect(await core.study.planSession({ minutes: 10 })).toEqual({
			ok: false,
			error: 'no-territory'
		});
	});
});
