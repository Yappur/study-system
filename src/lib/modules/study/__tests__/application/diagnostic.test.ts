import { describe, expect, it } from 'vitest';
import { createTestCore, type TestCore } from '#lib/composition/testing';
import type { Confidence } from '#lib/modules/progress';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ActiveDiagnostic } from '../../application/diagnostic.use-case';
import { CONVERTIR, GRADOS, RADIAN, TERRITORY, territory } from '../fixtures';

/** Responde el diagnóstico completo como la UI y devuelve los objetivos preguntados en orden. */
async function runDiagnostic(
	core: TestCore,
	respond: (id: ObjectiveId) => { correct: boolean; confidence: Confidence }
) {
	const started = await core.study.diagnostic.startDiagnostic(TERRITORY);
	if (!started.ok) throw new Error(started.error);
	let active: ActiveDiagnostic = started.value;
	const asked: ObjectiveId[] = [];
	const mirages: boolean[] = [];

	for (;;) {
		const next = await core.study.diagnostic.nextQuestion(active);
		if (!next.ok) throw new Error(next.error);
		if (!next.value.question) break;
		const { question } = next.value;
		asked.push(question.objectiveId);
		const { correct, confidence } = respond(question.objectiveId);
		const submitted = core.study.diagnostic.submitAnswer(next.value.active, question, {
			answer: { type: 'single_choice', optionId: correct ? 'bien' : 'mal' },
			confidence,
			durationMs: 4000
		});
		await submitted.saved;
		mirages.push(submitted.mirage);
		active = submitted.active;
	}
	return { asked, mirages };
}

const level = async (core: TestCore, id: ObjectiveId) => (await core.progress.getMastery(id)).level;

describe('diagnóstico inicial (study con el núcleo en memoria)', () => {
	it('empieza por el objetivo intermedio y, si acierta, sube', async () => {
		const core = createTestCore({ territories: [territory] });
		const { asked } = await runDiagnostic(core, () => ({ correct: true, confidence: 2 }));
		expect(asked).toEqual([RADIAN, CONVERTIR]);
	});

	it('los aciertos dejan el objetivo en practicing y sus prerrequisitos en introduced', async () => {
		const core = createTestCore({ territories: [territory] });
		await runDiagnostic(core, () => ({ correct: true, confidence: 3 }));
		expect(await level(core, RADIAN)).toBe('practicing');
		expect(await level(core, CONVERTIR)).toBe('practicing');
		expect(await level(core, GRADOS)).toBe('introduced');

		const journal = await core.progress.readJournal();
		expect(journal.filter((e) => e.type === 'ObjectiveIntroduced').map((e) => e.payload)).toEqual([
			{ objectiveId: GRADOS, via: 'diagnostic' }
		]);
		const answers = journal.filter((e) => e.type === 'ExerciseAnswered');
		expect(answers.every((e) => e.schemaVersion === 3 && e.payload.context === 'diagnostic')).toBe(
			true
		);
		expect(answers.every((e) => e.payload.hintsUsed === 0)).toBe(true);
	});

	it('agenda los aciertos para un repaso pronto', async () => {
		const core = createTestCore({ territories: [territory] });
		await runDiagnostic(core, () => ({ correct: true, confidence: 2 }));
		core.clock.advanceDays(30);
		const due = await core.review.getDueObjectives(core.clock.now());
		expect(due.map((d) => d.objectiveId).sort()).toEqual([CONVERTIR, RADIAN].sort());
	});

	it('si falla, baja al prerrequisito; el error no crea tarjeta de repaso', async () => {
		const core = createTestCore({ territories: [territory] });
		const { asked, mirages } = await runDiagnostic(core, (id) => ({
			correct: id === GRADOS,
			confidence: 3
		}));
		expect(asked).toEqual([RADIAN, GRADOS]);
		expect(mirages).toEqual([true, false]);
		expect(await level(core, RADIAN)).toBe('introduced');
		expect(await level(core, GRADOS)).toBe('practicing');
		expect(await level(core, CONVERTIR)).toBe('unseen');

		core.clock.advanceDays(30);
		const due = await core.review.getDueObjectives(core.clock.now());
		expect(due.map((d) => d.objectiveId)).toEqual([GRADOS]);
	});

	it('un acierto adivinando no cuenta: baja como si hubiera fallado', async () => {
		const core = createTestCore({ territories: [territory] });
		const { asked } = await runDiagnostic(core, () => ({ correct: true, confidence: 1 }));
		expect(asked).toEqual([RADIAN, GRADOS]);
		expect(await level(core, RADIAN)).toBe('introduced');
	});

	it('nunca deja un objetivo en solid', async () => {
		const core = createTestCore({ territories: [territory] });
		await runDiagnostic(core, () => ({ correct: true, confidence: 3 }));
		const map = await core.progress.getMasteryMap();
		expect([...map.values()].some((m) => m.level === 'solid' || m.level === 'mastered')).toBe(
			false
		);
	});
});
