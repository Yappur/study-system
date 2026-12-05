import { describe, expect, it } from 'vitest';
import { DIAGNOSTIC_MIN_CONFIDENCE as PROGRESS_DIAGNOSTIC_MIN_CONFIDENCE } from '#lib/modules/progress';
import type { ObjectiveId, Uuid } from '#lib/shared/kernel/ids';
import { dueObjectives } from '../../domain/due-queue';
import { forecast } from '../../domain/forecast';
import { DIAGNOSTIC_MIN_CONFIDENCE, type GradableAnswer, ratingFor } from '../../domain/rating';
import type { ReviewCard } from '../../domain/review-card';

const answer = (
	correct: boolean,
	hintsUsed: number,
	confidence: GradableAnswer['confidence'],
	context: GradableAnswer['context'] = 'review'
): GradableAnswer => ({ context, correct, hintsUsed, confidence });

describe('ratingFor (mapeo de data-model.md)', () => {
	it('incorrecto → Again, sin importar pistas ni confianza', () => {
		expect(ratingFor(answer(false, 0, 3))).toBe('again');
		expect(ratingFor(answer(false, 2, 1))).toBe('again');
	});

	it('correcto con pistas → Hard', () => {
		expect(ratingFor(answer(true, 1, 3))).toBe('hard');
	});

	it('correcto sin pistas con confianza 1 o 2 → Good', () => {
		expect(ratingFor(answer(true, 0, 1))).toBe('good');
		expect(ratingFor(answer(true, 0, 2))).toBe('good');
	});

	it('correcto sin pistas con confianza 3 → Easy', () => {
		expect(ratingFor(answer(true, 0, 3))).toBe('easy');
	});

	it('solo alimentan la tarjeta las respuestas de práctica y de repaso', () => {
		expect(ratingFor(answer(true, 0, 2, 'practice'))).toBe('good');
		expect(ratingFor(answer(true, 0, 2, 'pretest'))).toBeNull();
		expect(ratingFor(answer(true, 0, 2, 'challenge'))).toBeNull();
	});

	describe('diagnóstico', () => {
		it('acierto sin pistas con confianza ≥ 2 → Hard, para repasarlo pronto', () => {
			expect(ratingFor(answer(true, 0, 2, 'diagnostic'))).toBe('hard');
			expect(ratingFor(answer(true, 0, 3, 'diagnostic'))).toBe('hard');
		});

		it('errores, aciertos adivinando o con pistas no crean tarjeta', () => {
			expect(ratingFor(answer(false, 0, 3, 'diagnostic'))).toBeNull();
			expect(ratingFor(answer(true, 0, 1, 'diagnostic'))).toBeNull();
			expect(ratingFor(answer(true, 1, 3, 'diagnostic'))).toBeNull();
		});

		it('usa el mismo umbral de confianza que progress', () => {
			expect(DIAGNOSTIC_MIN_CONFIDENCE).toBe(PROGRESS_DIAGNOSTIC_MIN_CONFIDENCE);
		});
	});
});

const NOW = new Date('2026-12-10T12:00:00.000Z');
const card = (objectiveId: string, due: string): ReviewCard => ({
	objectiveId: objectiveId as ObjectiveId,
	due,
	lastReviewedAt: '2026-12-01T12:00:00.000Z',
	lastEventId: '00000000-0000-7000-8000-000000000001' as Uuid,
	reviews: 1,
	state: {}
});

describe('dueObjectives', () => {
	const cards = [
		card('futuro', '2026-12-11T12:00:00.000Z'),
		card('reciente', '2026-12-10T11:00:00.000Z'),
		card('atrasado', '2026-12-05T12:00:00.000Z'),
		card('justo', NOW.toISOString())
	];

	it('devuelve los vencidos, del más atrasado al más reciente', () => {
		expect(dueObjectives(cards, NOW).map((d) => d.objectiveId)).toEqual([
			'atrasado',
			'reciente',
			'justo'
		]);
	});

	it('informa cuándo venció cada uno', () => {
		expect(dueObjectives(cards, NOW)[0]).toEqual({
			objectiveId: 'atrasado',
			due: '2026-12-05T12:00:00.000Z'
		});
	});
});

describe('forecast', () => {
	it('cuenta los repasos por día a partir de ahora; los atrasados van al día 0', () => {
		const cards = [
			card('atrasado', '2026-12-01T00:00:00.000Z'),
			card('hoy', '2026-12-10T20:00:00.000Z'),
			card('manana', '2026-12-11T13:00:00.000Z'),
			card('lejos', '2026-12-30T00:00:00.000Z')
		];
		expect(forecast(cards, NOW, 3)).toEqual([
			{ day: 0, count: 2 },
			{ day: 1, count: 1 },
			{ day: 2, count: 0 }
		]);
	});

	it('con cero días devuelve una lista vacía', () => {
		expect(forecast([], NOW, 0)).toEqual([]);
	});
});

describe('calificación de una tarjeta', () => {
	const card = { context: 'review', hintsUsed: 0, confidence: 3, selfGraded: true } as const;

	it('un acierto autoevaluado nunca es easy', () => {
		expect(ratingFor({ ...card, correct: true })).toBe('good');
		expect(ratingFor({ ...card, correct: false })).toBe('again');
	});
});
