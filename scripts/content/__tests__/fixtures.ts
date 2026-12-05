import type { SourceFile } from '../validate-catalog';

/**
 * Territorio mínimo que cumple las 14 reglas. Cada test lo copia y rompe una sola cosa,
 * así un fallo apunta a la regla que se quiere probar y no a otra.
 */
export function validTerritory() {
	return {
		id: 'fixture',
		title: 'Fixture',
		summary: 'Territorio de prueba.',
		category: 'matematica',
		version: 1,
		status: 'draft',
		concepts: [concept('concepto-uno'), concept('concepto-dos')],
		objectives: [
			{
				id: 'recordar-uno',
				conceptId: 'concepto-uno',
				statement: 'Recuerda uno.',
				level: 'remember'
			},
			{ id: 'aplicar-dos', conceptId: 'concepto-dos', statement: 'Aplica dos.', level: 'apply' }
		],
		prerequisites: [
			{ from: 'recordar-uno', to: 'aplicar-dos', strength: 'required', reason: 'Se usa uno.' }
		],
		relations: [{ from: 'concepto-uno', to: 'concepto-dos', type: 'related_to' }],
		misconceptions: [
			{
				id: 'error-uno',
				objectiveId: 'recordar-uno',
				description: 'Confunde.',
				correction: 'Así no.'
			},
			{
				id: 'error-dos',
				objectiveId: 'aplicar-dos',
				description: 'Suma.',
				correction: 'Se multiplica.'
			}
		],
		exercises: [
			{
				id: 'elegir-uno',
				objectiveId: 'recordar-uno',
				type: 'single_choice',
				contexts: ['pretest', 'practice'],
				prompt: '¿Cuál es?',
				options: [
					{ id: 'a', text: 'La correcta' },
					{ id: 'b', text: 'La incorrecta', misconceptionId: 'error-uno' }
				],
				correctOptionId: 'a',
				hints: ['Pensá en la definición.']
			},
			{
				id: 'multiplicar',
				objectiveId: 'aplicar-dos',
				type: 'numeric',
				contexts: ['pretest', 'practice', 'review'],
				prompt: 'Calculá {a} por {b}.',
				params: { a: { min: 1, max: 5, step: 1 }, b: { values: [3, 4] } },
				answer: 'a * b',
				tolerance: 0.01,
				variants: 5,
				hints: ['¿Qué operación es «por»?', 'Multiplicá {a} × {b}.'],
				commonWrongAnswers: [{ answer: 'a + b', misconceptionId: 'error-dos' }]
			},
			{
				id: 'escribir-resultado',
				objectiveId: 'aplicar-dos',
				type: 'short_text',
				contexts: ['practice', 'review'],
				prompt: '¿Cuánto es dos por tres, en palabras?',
				acceptedAnswers: ['seis'],
				normalize: { case: true, accents: true, spaces: true },
				hints: ['Contá de dos en dos.']
			},
			{
				id: 'ordenar-pasos',
				objectiveId: 'aplicar-dos',
				type: 'ordering',
				contexts: ['practice', 'challenge'],
				prompt: 'Ordená los pasos.',
				items: [
					{ id: 'leer', text: 'Leer' },
					{ id: 'calcular', text: 'Calcular' }
				],
				correctOrder: ['leer', 'calcular'],
				hints: ['¿Qué hacés primero?']
			},
			{
				id: 'elegir-operacion',
				objectiveId: 'aplicar-dos',
				type: 'single_choice',
				contexts: ['challenge'],
				prompt: '¿Qué operación corresponde?',
				options: [
					{ id: 'multiplicar', text: 'Multiplicar' },
					{ id: 'sumar', text: 'Sumar', misconceptionId: 'error-dos' }
				],
				correctOptionId: 'multiplicar',
				hints: ['Releé el enunciado.']
			}
		],
		sources: [{ id: 'apunte', title: 'Apunte propio', kind: 'other' }]
	};
}

export type FixtureTerritory = ReturnType<typeof validTerritory>;

/**
 * Otro territorio válido para tests que cruzan territorios. Renombra los ids de objetivos y
 * ejercicios porque deben ser únicos en todo el catálogo (regla 14).
 */
export function otherTerritory(id: string): FixtureTerritory {
	const base = validTerritory();
	let json = JSON.stringify({ ...base, id });
	for (const element of [...base.objectives, ...base.exercises]) {
		json = json.replaceAll(`"${element.id}"`, `"${element.id}-${id}"`);
	}
	return JSON.parse(json);
}

function concept(id: string) {
	return {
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
	};
}

export function source(data: unknown, folder = 'fixture'): SourceFile {
	return { folder, data };
}
