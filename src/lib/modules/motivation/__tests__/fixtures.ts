// Copia del territorio de prueba de study: un módulo no importa archivos internos de otro.
import type { PublishedTerritory } from '#lib/modules/knowledge';
import type { ExerciseId, MisconceptionId, ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';

export const GRADOS = 'leer-grados' as ObjectiveId;
export const RADIAN = 'explicar-radian' as ObjectiveId;
export const CONVERTIR = 'convertir' as ObjectiveId;
export const TERRITORY = 'angulos' as TerritoryId;

const choice = (
	id: string,
	objectiveId: ObjectiveId,
	contexts: ('pretest' | 'practice' | 'review' | 'challenge')[]
) => ({
	id: id as ExerciseId,
	objectiveId,
	type: 'single_choice' as const,
	contexts,
	prompt: `¿${id}?`,
	hints: ['Pista 1.', 'Pista 2.'],
	options: [
		{ id: 'bien', text: 'Bien' },
		{ id: 'mal', text: 'Mal', misconceptionId: `${objectiveId}-error` as MisconceptionId }
	],
	correctOptionId: 'bien'
});

/**
 *   leer-grados ─► explicar-radian ─► convertir
 * explicar-radian tiene checklist y un ejercicio de explicación libre.
 */
export const territory: PublishedTerritory = {
	id: TERRITORY,
	title: 'Ángulos',
	summary: 'Resumen.',
	category: 'matematica',
	version: 1,
	status: 'published',
	concepts: ['grados', 'radianes'].map((id) => ({
		id,
		title: id,
		summary: 'Resumen.',
		whyItMatters: 'Importa.',
		explanations: {
			intuition: 'Intuición.',
			analogy: 'Analogía.',
			example: 'Ejemplo.',
			formal: 'Formal.',
			limits: 'Límites.'
		}
	})),
	objectives: [
		{ id: GRADOS, conceptId: 'grados', statement: 'Lee ángulos en grados.', level: 'remember' },
		{
			id: RADIAN,
			conceptId: 'radianes',
			statement: 'Explica qué es un radián.',
			level: 'understand',
			explainChecklist: ['Arco igual al radio.', 'No depende del círculo.']
		},
		{ id: CONVERTIR, conceptId: 'radianes', statement: 'Convierte grados.', level: 'apply' }
	],
	prerequisites: [
		{ from: GRADOS, to: RADIAN, strength: 'required', reason: 'r' },
		{ from: RADIAN, to: CONVERTIR, strength: 'required', reason: 'r' }
	],
	relations: [],
	misconceptions: [GRADOS, RADIAN, CONVERTIR].map((objectiveId) => ({
		id: `${objectiveId}-error` as MisconceptionId,
		objectiveId,
		description: 'Error típico.',
		correction: 'Corrección.'
	})),
	exercises: [
		choice('grados-1', GRADOS, ['pretest', 'practice', 'review']),
		choice('grados-2', GRADOS, ['pretest', 'practice', 'review', 'challenge']),
		choice('grados-3', GRADOS, ['practice']),
		choice('radian-1', RADIAN, ['pretest', 'practice', 'review']),
		choice('radian-2', RADIAN, ['practice', 'review']),
		{
			id: 'radian-libre' as ExerciseId,
			objectiveId: RADIAN,
			type: 'explain',
			contexts: ['practice'],
			prompt: 'Explicá qué es un radián.',
			hints: []
		},
		choice('convertir-1', CONVERTIR, ['practice', 'review'])
	],
	sources: []
};
