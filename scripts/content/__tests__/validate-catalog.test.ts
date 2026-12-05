import { describe, expect, it } from 'vitest';
import type { Issue } from '../issues';
import { hasErrors, validateCatalog } from '../validate-catalog';
import { type FixtureTerritory, otherTerritory, source, validTerritory } from './fixtures';

function issuesFor(change: (t: FixtureTerritory) => void): Issue[] {
	const territory = validTerritory();
	change(territory);
	return validateCatalog([source(territory)]).issues;
}

function rules(issues: Issue[]): number[] {
	return [...new Set(issues.filter((i) => i.severity === 'error').map((i) => i.rule))];
}

const exercise = (t: FixtureTerritory, id: string) => {
	const found = t.exercises.find((e) => e.id === id);
	if (!found) throw new Error(`fixture sin ${id}`);
	return found as Record<string, unknown>;
};

describe('validateCatalog', () => {
	it('acepta el territorio de referencia sin errores ni avisos', () => {
		expect(validateCatalog([source(validTerritory())]).issues).toEqual([]);
	});

	describe('estructura', () => {
		it('regla 1: rechaza un JSON que no cumple el esquema', () => {
			const issues = issuesFor((t) => Object.assign(t, { status: 'listo' }));
			expect(rules(issues)).toEqual([1]);
			expect(issues[0]?.path).toBe('status');
		});

		it('regla 1: el id del territorio debe coincidir con su carpeta', () => {
			const { issues } = validateCatalog([source(validTerritory(), 'otra-carpeta')]);
			expect(rules(issues)).toEqual([1]);
		});

		it('regla 2: rechaza ids repetidos entre tipos de elemento', () => {
			expect(
				rules(
					issuesFor((t) => {
						t.exercises[0]!.id = 'concepto-uno';
					})
				)
			).toEqual([2]);
		});

		it('regla 3: rechaza referencias a elementos inexistentes', () => {
			expect(
				rules(
					issuesFor((t) => {
						t.objectives[0]!.conceptId = 'no-existe';
					})
				)
			).toContain(3);
			// La opción «a» pasa a ser distractor sin error típico: también salta la regla 9.
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').correctOptionId = 'z';
					})
				)
			).toContain(3);
		});

		it('regla 3: correctOrder debe ser una permutación de los items', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'ordenar-pasos').correctOrder = ['leer'];
					})
				)
			).toEqual([3]);
		});

		it('regla 3: avisa (sin fallar) si el prerrequisito viene de un territorio que no está en el repo', () => {
			const issues = issuesFor((t) => {
				t.prerequisites.push({
					from: 'algebra:despejar',
					to: 'recordar-uno',
					strength: 'recommended',
					reason: 'Base.'
				});
			});
			expect(hasErrors(issues)).toBe(false);
			expect(issues).toHaveLength(1);
			expect(issues[0]).toMatchObject({ rule: 3, severity: 'warning' });
		});

		it('regla 3: falla si el territorio externo existe pero el objetivo no', () => {
			const main = validTerritory();
			main.prerequisites.push({
				from: 'otro:no-existe',
				to: 'recordar-uno',
				strength: 'required',
				reason: 'Base.'
			});
			const other = otherTerritory('otro');
			const { issues } = validateCatalog([source(main), source(other, 'otro')]);
			expect(rules(issues)).toEqual([3]);
		});

		it('regla 14: rechaza objetivos o ejercicios con el mismo id en otro territorio', () => {
			const other = otherTerritory('otro');
			const objective = other.objectives[0]!;
			const exercise = other.exercises[0]!;
			objective.id = 'recordar-uno';
			exercise.id = 'elegir-uno';
			for (const e of other.exercises)
				if (e.objectiveId === 'recordar-uno-otro') e.objectiveId = 'recordar-uno';
			for (const m of other.misconceptions)
				if (m.objectiveId === 'recordar-uno-otro') m.objectiveId = 'recordar-uno';
			for (const p of other.prerequisites)
				if (p.from === 'recordar-uno-otro') p.from = 'recordar-uno';
			const { issues } = validateCatalog([source(validTerritory()), source(other, 'otro')]);
			expect(rules(issues)).toEqual([14]);
			expect(issues.filter((i) => i.territoryId === 'otro').map((i) => i.path)).toEqual([
				'objectives[0].id',
				'exercises[0].id'
			]);
		});

		it('regla 14: acepta territorios distintos con ids distintos', () => {
			const { issues } = validateCatalog([
				source(validTerritory()),
				source(otherTerritory('otro'), 'otro')
			]);
			expect(issues).toEqual([]);
		});
	});

	describe('grafo', () => {
		it('regla 4: rechaza ciclos de prerrequisitos', () => {
			const issues = issuesFor((t) => {
				t.prerequisites.push({
					from: 'aplicar-dos',
					to: 'recordar-uno',
					strength: 'required',
					reason: 'Ciclo.'
				});
			});
			expect(rules(issues)).toEqual([4]);
		});

		it('regla 4: detecta ciclos que cruzan territorios', () => {
			const a = validTerritory();
			a.prerequisites.push({
				from: 'otro:aplicar-dos-otro',
				to: 'recordar-uno',
				strength: 'required',
				reason: 'x'
			});
			const b = otherTerritory('otro');
			b.prerequisites.push({
				from: 'fixture:aplicar-dos',
				to: 'recordar-uno-otro',
				strength: 'required',
				reason: 'x'
			});
			const { issues } = validateCatalog([source(a), source(b, 'otro')]);
			expect(rules(issues)).toEqual([4]);
		});

		it('regla 5: rechaza objetivos aislados', () => {
			expect(
				rules(
					issuesFor((t) => {
						t.prerequisites = [];
					})
				)
			).toEqual([5]);
		});
	});

	describe('pedagogía', () => {
		it('regla 6: un objetivo apply necesita 4 ejercicios y 2 aptos para review', () => {
			expect(
				rules(
					issuesFor((t) => {
						t.exercises.pop();
					})
				)
			).toEqual([6]);
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'escribir-resultado').contexts = ['practice'];
					})
				)
			).toEqual([6]);
		});

		it('regla 7: cada objetivo necesita un ejercicio apto para pretest', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').contexts = ['practice'];
					})
				)
			).toEqual([7]);
		});

		it('regla 8: un objetivo understand necesita de 2 a 5 ítems de checklist', () => {
			const issues = issuesFor((t) => {
				Object.assign(t.objectives[0]!, { level: 'understand', explainChecklist: ['Solo uno.'] });
			});
			expect(rules(issues)).toEqual([8]);
		});

		it('regla 9: cada distractor necesita misconceptionId', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').options = [
							{ id: 'a', text: 'La correcta' },
							{ id: 'b', text: 'Otra' }
						];
					})
				)
			).toEqual([9]);
		});

		it('regla 10: de 1 a 3 pistas', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').hints = [];
					})
				)
			).toEqual([10]);
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').hints = ['a', 'b', 'c', 'd'];
					})
				)
			).toEqual([10]);
		});

		it('regla 10: solo la última pista puede contener la respuesta', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').hints = ['Es la correcta, obvio.', 'Fin.'];
					})
				)
			).toEqual([10]);
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'elegir-uno').hints = ['Pensá.', 'Es «la correcta».'];
					})
				)
			).toEqual([]);
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'escribir-resultado').hints = ['Es SEIS.', 'Fin.'];
					})
				)
			).toEqual([10]);
		});

		it('regla 11: las cinco explicaciones deben estar completas', () => {
			expect(
				rules(
					issuesFor((t) => {
						t.concepts[0]!.explanations.limits = '…';
					})
				)
			).toEqual([11]);
		});
	});

	describe('calidad numérica', () => {
		it('regla 12: las variantes deben evaluar a números finitos', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'multiplicar').answer = 'a / 0';
					})
				)
			).toEqual([12]);
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'multiplicar').answer = 'a * c';
					})
				)
			).toEqual([12]);
		});

		it('regla 12: los placeholders deben coincidir con params', () => {
			expect(
				rules(
					issuesFor((t) => {
						exercise(t, 'multiplicar').prompt = 'Calculá {a} por {x}.';
					})
				)
			).toEqual([12]);
		});

		it('regla 13: ningún error típico puede coincidir con la respuesta correcta', () => {
			const issues = issuesFor((t) => {
				exercise(t, 'multiplicar').commonWrongAnswers = [
					{ answer: 'b * a', misconceptionId: 'error-dos' }
				];
			});
			expect(rules(issues)).toEqual([13]);
		});

		it('regla 10: una pista numérica no puede revelar el resultado de la variante', () => {
			expect(
				rules(
					issuesFor((t) => {
						Object.assign(exercise(t, 'multiplicar'), {
							params: { a: { values: [7] }, b: { values: [3] } },
							variants: 1,
							hints: ['Da 21.', 'Fin.']
						});
					})
				)
			).toEqual([10]);
		});
	});
});

describe('tarjetas', () => {
	const card = (objectiveId: string, extra: object = {}) =>
		({
			id: 'tarjeta-01',
			objectiveId,
			type: 'flashcard',
			contexts: ['practice', 'review'],
			prompt: 'Frente',
			back: 'Dorso',
			hints: [],
			...extra
		}) as unknown as FixtureTerritory['exercises'][number];
	const withCard = (extra: object = {}) =>
		issuesFor((t) => t.exercises.push(card(t.objectives[0]?.id ?? '', extra)));

	it('acepta una tarjeta sin pistas para practicar y repasar', () => {
		expect(withCard()).toEqual([]);
	});

	it('regla 15: rechaza otros contextos y las pistas', () => {
		expect(rules(withCard({ contexts: ['pretest'] }))).toEqual([15]);
		expect(rules(withCard({ hints: ['una'] }))).toEqual([15]);
	});
});
