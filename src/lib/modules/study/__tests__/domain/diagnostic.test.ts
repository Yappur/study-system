import { describe, expect, it } from 'vitest';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import {
	assumedPrerequisites,
	DIAGNOSTIC_MAX_QUESTIONS,
	type DiagnosticGraph,
	type DiagnosticState,
	isDiagnosticFinished,
	nextObjective,
	startDiagnosticState,
	withAnswer,
	withSkip
} from '../../domain/diagnostic';

const oid = (id: string) => id as ObjectiveId;

/** `edges`: [prerrequisito, objetivo]. */
function graph(objectives: string[], edges: [string, string][]): DiagnosticGraph {
	const requires = new Map<ObjectiveId, ObjectiveId[]>();
	for (const [from, to] of edges) {
		requires.set(oid(to), [...(requires.get(oid(to)) ?? []), oid(from)]);
	}
	return { objectives: objectives.map(oid), requires };
}

/** a → b → c → d → e → f → g: cada uno requiere al anterior. */
const CHAIN = graph(
	['a', 'b', 'c', 'd', 'e', 'f', 'g'],
	[
		['a', 'b'],
		['b', 'c'],
		['c', 'd'],
		['d', 'e'],
		['e', 'f'],
		['f', 'g']
	]
);

/** Responde con `knows` hasta terminar y devuelve el orden de las preguntas. */
function run(state: DiagnosticState, knows: (id: ObjectiveId) => boolean) {
	const asked: string[] = [];
	for (let id = nextObjective(state); id; id = nextObjective(state)) {
		asked.push(id);
		state = withAnswer(state, id, knows(id));
	}
	return { asked, state };
}

describe('diagnóstico adaptativo', () => {
	it('empieza por un objetivo intermedio', () => {
		expect(nextObjective(startDiagnosticState(CHAIN))).toBe('d');
	});

	it('si acierta, sube a objetivos más avanzados', () => {
		const state = withAnswer(startDiagnosticState(CHAIN), oid('d'), true);
		expect(nextObjective(state)).toBe('f');
	});

	it('si falla, baja a sus prerrequisitos', () => {
		const state = withAnswer(startDiagnosticState(CHAIN), oid('d'), false);
		expect(nextObjective(state)).toBe('b');
	});

	it('en una cadena hace una búsqueda binaria de la frontera', () => {
		const knowsUpToE = (id: ObjectiveId) => id <= 'e';
		const { asked, state } = run(startDiagnosticState(CHAIN), knowsUpToE);
		expect(asked).toEqual(['d', 'f', 'e']);
		expect(Object.fromEntries(state.verdicts)).toEqual({
			a: 'known',
			b: 'known',
			c: 'known',
			d: 'known',
			e: 'known',
			f: 'unknown',
			g: 'unknown'
		});
	});

	it('un acierto deduce sabidos todos sus prerrequisitos, directos e indirectos', () => {
		const state = withAnswer(startDiagnosticState(CHAIN), oid('d'), true);
		expect(['a', 'b', 'c'].map((id) => state.verdicts.get(oid(id)))).toEqual([
			'known',
			'known',
			'known'
		]);
	});

	it('un fallo deduce no sabido todo lo que depende del objetivo', () => {
		const state = withAnswer(startDiagnosticState(CHAIN), oid('d'), false);
		expect(['e', 'f', 'g'].map((id) => state.verdicts.get(oid(id)))).toEqual([
			'unknown',
			'unknown',
			'unknown'
		]);
	});

	it('cuando una rama se resuelve, sigue con otra', () => {
		// Dos cadenas independientes: x1 → x2 → x3 y y1 → y2 → y3.
		const twoBranches = graph(
			['x1', 'x2', 'x3', 'y1', 'y2', 'y3'],
			[
				['x1', 'x2'],
				['x2', 'x3'],
				['y1', 'y2'],
				['y2', 'y3']
			]
		);
		const { asked, state } = run(startDiagnosticState(twoBranches), () => true);
		expect(asked).toEqual(['x2', 'x3', 'y2', 'y3']);
		expect([...state.verdicts.values()].every((v) => v === 'known')).toBe(true);
	});

	it('en un rombo prefiere el objetivo que resuelve más en el peor caso', () => {
		// base → izq, base → der, izq + der → cima.
		const diamond = graph(
			['base', 'izq', 'der', 'cima'],
			[
				['base', 'izq'],
				['base', 'der'],
				['izq', 'cima'],
				['der', 'cima']
			]
		);
		// izq y der resuelven 2 en el peor caso; empata y desempata el id.
		expect(nextObjective(startDiagnosticState(diamond))).toBe('der');
	});

	it(`no pasa de ${DIAGNOSTIC_MAX_QUESTIONS} preguntas`, () => {
		const isolated = graph(
			Array.from({ length: 30 }, (_, i) => `o${String(i).padStart(2, '0')}`),
			[]
		);
		const { asked, state } = run(startDiagnosticState(isolated), () => true);
		expect(asked).toHaveLength(DIAGNOSTIC_MAX_QUESTIONS);
		expect(isDiagnosticFinished(state)).toBe(true);
	});

	it('un objetivo salteado no cuenta como pregunta y no se vuelve a elegir', () => {
		let state = withSkip(startDiagnosticState(CHAIN), oid('d'));
		expect(state.answers).toHaveLength(0);
		expect(state.verdicts.get(oid('d'))).toBe('skipped');
		expect(nextObjective(state)).not.toBe('d');
		state = withAnswer(state, nextObjective(state)!, true);
		expect(state.answers).toHaveLength(1);
	});

	it('termina cuando no queda nada pendiente', () => {
		const state = withAnswer(startDiagnosticState(CHAIN), oid('g'), true);
		expect(isDiagnosticFinished(state)).toBe(true);
	});

	it('es determinista', () => {
		const knows = (id: ObjectiveId) => id <= 'c';
		expect(run(startDiagnosticState(CHAIN), knows).asked).toEqual(
			run(startDiagnosticState(CHAIN), knows).asked
		);
	});

	it('rechaza responder un objetivo que no está pendiente', () => {
		const state = withAnswer(startDiagnosticState(CHAIN), oid('d'), true);
		expect(() => withAnswer(state, oid('a'), true)).toThrow();
	});
});

describe('assumedPrerequisites', () => {
	it('devuelve los prerrequisitos de los aciertos que no se preguntaron', () => {
		const answers = [
			{ objectiveId: oid('d'), passed: true },
			{ objectiveId: oid('b'), passed: true },
			{ objectiveId: oid('f'), passed: false }
		];
		expect(assumedPrerequisites(CHAIN, answers)).toEqual(['a', 'c']);
	});

	it('un fallo no supone nada', () => {
		expect(assumedPrerequisites(CHAIN, [{ objectiveId: oid('d'), passed: false }])).toEqual([]);
	});
});
