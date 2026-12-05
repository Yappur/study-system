import { describe, expect, it } from 'vitest';
import type { PublishedTerritory } from '#lib/modules/knowledge';
import type { Answer, PracticeItem } from '#lib/modules/practice';
import type { SessionId } from '#lib/modules/progress';
import type { ExerciseId, MisconceptionId, ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import { createTestCore, type TestCore } from '../testing';

const CATETO = 'calcular-cateto' as ObjectiveId;
const COMPONENTES = 'descomponer-vector' as ObjectiveId;
const SENO_ADYACENTE = 'seno-adyacente' as MisconceptionId;

const territory: PublishedTerritory = {
	id: 'trigonometria' as TerritoryId,
	title: 'Trigonometría',
	summary: 'Resumen.',
	category: 'matematica',
	version: 1,
	status: 'published',
	concepts: ['seno', 'vectores'].map((id) => ({
		id,
		title: id,
		summary: 'Resumen.',
		whyItMatters: 'Importa.',
		explanations: { intuition: 'a', analogy: 'b', example: 'c', formal: 'd', limits: 'e' }
	})),
	objectives: [
		{
			id: CATETO,
			conceptId: 'seno',
			statement: 'Calcula un cateto con el seno.',
			level: 'apply',
			explainChecklist: ['Opuesto sobre hipotenusa.', 'Depende solo del ángulo.']
		},
		{
			id: COMPONENTES,
			conceptId: 'vectores',
			statement: 'Descompone un vector.',
			level: 'apply'
		}
	],
	prerequisites: [{ from: CATETO, to: COMPONENTES, strength: 'required', reason: 'Usa el seno.' }],
	relations: [],
	misconceptions: [
		{
			id: SENO_ADYACENTE,
			objectiveId: CATETO,
			description: 'Usa el adyacente.',
			correction: 'El seno usa el opuesto.'
		}
	],
	exercises: [
		{
			id: 'elegir-razon' as ExerciseId,
			objectiveId: CATETO,
			type: 'single_choice',
			contexts: ['pretest', 'practice', 'review'],
			prompt: '¿Qué razón usa opuesto e hipotenusa?',
			hints: ['Pensá en SOH.'],
			options: [
				{ id: 'seno', text: 'Seno' },
				{ id: 'coseno', text: 'Coseno', misconceptionId: SENO_ADYACENTE }
			],
			correctOptionId: 'seno'
		},
		{
			id: 'elegir-componente' as ExerciseId,
			objectiveId: COMPONENTES,
			type: 'single_choice',
			contexts: ['practice'],
			prompt: '¿Qué componente usa el coseno?',
			hints: ['La horizontal.'],
			options: [
				{ id: 'x', text: 'x' },
				{ id: 'y', text: 'y' }
			],
			correctOptionId: 'x'
		}
	],
	sources: []
};

/** Lo que haría la sesión de estudio (bloque C): elegir, corregir y registrar. */
async function study(
	core: TestCore,
	options: {
		optionId: string;
		confidence: 1 | 2 | 3;
		session: string;
		context?: 'practice' | 'review';
	}
) {
	const context = options.context ?? 'practice';
	const picked = await core.practice.pickExercise(CATETO, { context });
	if (!picked.ok) throw new Error(picked.error);
	const item: PracticeItem = picked.value;
	const answer: Answer = { type: 'single_choice', optionId: options.optionId };
	const result = core.practice.checkAnswer(item, answer);

	await core.progress.record({
		type: 'ExerciseAnswered',
		payload: {
			exerciseId: item.exercise.id,
			objectiveId: CATETO,
			sessionId: options.session as SessionId,
			context,
			correct: result.correct,
			confidence: options.confidence,
			hintsUsed: 0,
			durationMs: 12_000,
			...(result.misconceptionId ? { misconceptionId: result.misconceptionId } : {})
		}
	});
	return result;
}

async function solidObjectives(core: TestCore) {
	const map = await core.progress.getMasteryMap();
	return new Set(
		[...map.values()]
			.filter((m) => m.level === 'solid' || m.level === 'mastered')
			.map((m) => m.objectiveId)
	);
}

describe('núcleo de aprendizaje (knowledge → practice → progress → review)', () => {
	it('lleva un objetivo de nuevo a solid, desbloquea el siguiente y agenda su repaso', async () => {
		const core = createTestCore({ territories: [territory] });

		const before = await core.knowledge.getUnlockedObjectives(
			territory.id,
			await solidObjectives(core)
		);
		expect(before.ok && before.value.map((o) => o.id)).toEqual([CATETO]);

		await study(core, { optionId: 'seno', confidence: 2, session: 's1' });
		expect((await core.progress.getMastery(CATETO)).level).toBe('practicing');
		core.clock.advanceDays(1);
		await study(core, { optionId: 'seno', confidence: 2, session: 's2' });
		expect((await core.progress.getMastery(CATETO)).level).toBe('solid');

		const after = await core.knowledge.getUnlockedObjectives(
			territory.id,
			await solidObjectives(core)
		);
		expect(after.ok && after.value.map((o) => o.id)).toEqual([CATETO, COMPONENTES]);

		// La suscripción ya actualizó la tarjeta: no vence hoy, sí más adelante.
		expect(await core.review.getDueObjectives(core.clock.now())).toEqual([]);
		const forecast = await core.review.getForecast(core.clock.now(), 30);
		expect(forecast.reduce((sum, day) => sum + day.count, 0)).toBe(1);
	});

	it('un espejismo queda diagnosticado, prioriza el repaso y se cuenta en la calibración', async () => {
		const core = createTestCore({ territories: [territory] });

		const result = await study(core, { optionId: 'coseno', confidence: 3, session: 's1' });
		expect(result.feedback).toMatchObject({ kind: 'misconception' });

		expect((await core.progress.getPendingMirages()).map((m) => m.objectiveId)).toEqual([CATETO]);
		expect(await core.progress.getActiveMisconceptions()).toEqual([
			expect.objectContaining({ misconceptionId: SENO_ADYACENTE, mirage: true })
		]);
		// Con una sola respuesta no hay puntaje todavía, pero el error con confianza 3 ya cuenta.
		const calibration = await core.progress.getCalibration();
		expect(calibration).toMatchObject({ status: 'insufficient-data', missing: 19 });
		expect(calibration.buckets[2]).toMatchObject({ confidence: 3, answers: 1, correct: 0 });

		core.clock.advanceDays(0.01);
		expect(
			(await core.review.getDueObjectives(core.clock.now())).map((d) => d.objectiveId)
		).toEqual([CATETO]);

		await study(core, { optionId: 'seno', confidence: 2, session: 's2', context: 'review' });
		expect(await core.progress.getPendingMirages()).toEqual([]);
		expect(await core.progress.getActiveMisconceptions()).toEqual([]);
	});

	it('un objetivo solid sin repasar se desvanece sin bajar de nivel', async () => {
		const core = createTestCore({ territories: [territory] });
		await study(core, { optionId: 'seno', confidence: 2, session: 's1' });
		core.clock.advanceDays(1);
		await study(core, { optionId: 'seno', confidence: 2, session: 's2' });

		expect(await core.review.getFadingObjectives(core.clock.now())).toEqual([]);
		core.clock.advanceDays(60);
		expect(
			(await core.review.getFadingObjectives(core.clock.now())).map((f) => f.objectiveId)
		).toEqual([CATETO]);
		expect((await core.progress.getMastery(CATETO)).level).toBe('solid');
	});

	it('las proyecciones reconstruidas desde el diario coinciden con las incrementales', async () => {
		const core = createTestCore({ territories: [territory] });
		await study(core, { optionId: 'seno', confidence: 3, session: 's1' });
		core.clock.advanceDays(2);
		await study(core, { optionId: 'coseno', confidence: 1, session: 's2' });
		const mastery = await core.progress.getMasteryMap();
		const due = await core.review.getForecast(core.clock.now(), 10);

		await core.progress.rebuildProjections();
		await core.review.rebuildCards();

		expect(await core.progress.getMasteryMap()).toEqual(mastery);
		expect(await core.review.getForecast(core.clock.now(), 10)).toEqual(due);
	});
});
