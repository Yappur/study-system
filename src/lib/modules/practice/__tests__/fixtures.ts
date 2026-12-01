import type { ExerciseId, MisconceptionId, ObjectiveId } from '#lib/shared/kernel/ids';
import type {
	Exercise,
	ExplainExercise,
	Misconception,
	NumericExercise,
	OrderingExercise,
	ShortTextExercise,
	SingleChoiceExercise
} from '../domain/exercise';

export const eid = (id: string) => id as ExerciseId;
export const mid = (id: string) => id as MisconceptionId;
export const oid = (id: string) => id as ObjectiveId;

const base = (id: string) => ({
	id: eid(id),
	objectiveId: oid('calcular-cateto'),
	contexts: ['practice', 'review'] as const,
	prompt: 'Enunciado.',
	hints: ['General.', 'Más específica.', 'Procedimiento.']
});

export const adjacentSide: Misconception = {
	id: mid('seno-adyacente'),
	objectiveId: oid('calcular-cateto'),
	description: 'Usa el adyacente.',
	correction: 'El seno usa el opuesto.'
};

export const singleChoice = (): SingleChoiceExercise => ({
	...base('elegir-razon'),
	type: 'single_choice',
	options: [
		{ id: 'seno', text: 'Seno' },
		{ id: 'coseno', text: 'Coseno', misconceptionId: adjacentSide.id },
		{ id: 'otra', text: 'Otra' }
	],
	correctOptionId: 'seno'
});

export const numeric = (): NumericExercise => ({
	...base('cateto-seno'),
	type: 'numeric',
	tolerance: 0.01,
	unit: 'm',
	variants: [
		{
			variantId: 'cateto-seno#0',
			prompt: 'Escalera de 4 m a 30°.',
			hints: ['Variante: general.', 'Variante: específica.'],
			answer: 2,
			wrongAnswers: [{ answer: 3.4641, misconceptionId: adjacentSide.id }]
		},
		{
			variantId: 'cateto-seno#1',
			prompt: 'Escalera de 6 m a 30°.',
			hints: ['Otra variante.'],
			answer: 3,
			wrongAnswers: []
		}
	]
});

export const shortText = (
	normalize = { case: true, accents: true, spaces: true }
): ShortTextExercise => ({
	...base('nombrar-lado'),
	type: 'short_text',
	acceptedAnswers: ['Cateto opuesto', 'opuesto'],
	normalize
});

export const ordering = (): OrderingExercise => ({
	...base('ordenar-pasos'),
	type: 'ordering',
	items: [
		{ id: 'identificar', text: 'Identificar lados' },
		{ id: 'elegir', text: 'Elegir razón' },
		{ id: 'despejar', text: 'Despejar' }
	],
	correctOrder: ['identificar', 'elegir', 'despejar']
});

export const explain = (): ExplainExercise => ({
	...base('explicar-seno'),
	type: 'explain',
	contexts: ['practice']
});

export const withContexts = <T extends Exercise>(
	exercise: T,
	id: string,
	contexts: Exercise['contexts']
): T => ({ ...exercise, id: eid(id), contexts });
