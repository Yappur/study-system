import { describe, expect, it } from 'vitest';
import { seededRandomSource } from '#lib/shared/kernel/random-source';
import type { PracticeItem } from '../../domain/exercise';
import { pickExercise } from '../../domain/exercise-picker';
import { getNextHint } from '../../domain/hint-ladder';
import { parseNumber } from '../../domain/parse-number';
import {
	eid,
	explain,
	numeric,
	ordering,
	shortText,
	singleChoice,
	withContexts
} from '../fixtures';

describe('parseNumber', () => {
	it('lee enteros, decimales con punto o coma y negativos', () => {
		expect(parseNumber('42')).toBe(42);
		expect(parseNumber('3.5')).toBe(3.5);
		expect(parseNumber('3,5')).toBe(3.5);
		expect(parseNumber('-0,25')).toBe(-0.25);
		expect(parseNumber('.5')).toBe(0.5);
	});

	it('rechaza texto, vacíos y formatos ambiguos', () => {
		expect(parseNumber('')).toBeNull();
		expect(parseNumber('dos')).toBeNull();
		expect(parseNumber('1.234,5')).toBeNull();
		expect(parseNumber('2 m')).toBeNull();
		expect(parseNumber('Infinity')).toBeNull();
	});
});

describe('getNextHint', () => {
	const item = (exercise: PracticeItem['exercise']): PracticeItem => ({
		exercise,
		misconceptions: []
	});

	it('entrega las pistas en orden, de la más general a la más específica', () => {
		expect(getNextHint(item(shortText()), 0)).toBe('General.');
		expect(getNextHint(item(shortText()), 2)).toBe('Procedimiento.');
	});

	it('devuelve null cuando no quedan pistas', () => {
		expect(getNextHint(item(shortText()), 3)).toBeNull();
	});

	it('en un numérico usa las pistas de la variante presentada', () => {
		const exercise = numeric();
		const numericItem: PracticeItem = {
			exercise,
			variant: exercise.variants[0]!,
			misconceptions: []
		};
		expect(getNextHint(numericItem, 0)).toBe('Variante: general.');
	});
});

describe('pickExercise', () => {
	const exercises = [
		withContexts(singleChoice(), 'a', ['pretest', 'practice']),
		withContexts(ordering(), 'b', ['practice', 'review']),
		withContexts(shortText(), 'c', ['review']),
		withContexts(explain(), 'd', ['practice'])
	];
	const random = () => seededRandomSource(7);

	it('solo elige ejercicios aptos para el contexto pedido', () => {
		for (let seed = 0; seed < 20; seed++) {
			const picked = pickExercise(exercises, { context: 'review' }, seededRandomSource(seed));
			expect(['b', 'c']).toContain(picked?.exercise.id);
		}
	});

	it('evita los ejercicios excluidos', () => {
		const picked = pickExercise(exercises, { context: 'review', exclude: [eid('b')] }, random());
		expect(picked?.exercise.id).toBe('c');
	});

	it('si la exclusión deja la lista vacía, vuelve a usar los excluidos', () => {
		const picked = pickExercise(exercises, { context: 'pretest', exclude: [eid('a')] }, random());
		expect(picked?.exercise.id).toBe('a');
	});

	it('filtra por tipo cuando se piden tipos concretos', () => {
		for (let seed = 0; seed < 20; seed++) {
			const onlyExplain = pickExercise(
				exercises,
				{ context: 'practice', types: ['explain'] },
				seededRandomSource(seed)
			);
			expect(onlyExplain?.exercise.id).toBe('d');
			const noExplain = pickExercise(
				exercises,
				{ context: 'practice', types: ['single_choice', 'ordering'] },
				seededRandomSource(seed)
			);
			expect(['a', 'b']).toContain(noExplain?.exercise.id);
		}
	});

	it('devuelve null si no hay ejercicios para el contexto', () => {
		expect(pickExercise(exercises, { context: 'challenge' }, random())).toBeNull();
	});

	it('elige una variante del ejercicio numérico', () => {
		const picked = pickExercise([numeric()], { context: 'practice' }, random());
		expect(['cateto-seno#0', 'cateto-seno#1']).toContain(picked?.variant?.variantId);
	});

	it('con la misma semilla elige siempre lo mismo', () => {
		const first = pickExercise(exercises, { context: 'practice' }, seededRandomSource(3));
		const second = pickExercise(exercises, { context: 'practice' }, seededRandomSource(3));
		expect(first).toEqual(second);
	});
});
