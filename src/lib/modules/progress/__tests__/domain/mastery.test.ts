import { describe, expect, it } from 'vitest';
import type { AnyJournalEvent } from '../../domain/journal-event';
import {
	computeMastery,
	FADING_RETRIEVABILITY_THRESHOLD,
	isAtLeast,
	isFading,
	MASTERY_REVIEW_DELAY_DAYS
} from '../../domain/mastery';
import { answered, introduced, OBJECTIVE, selfChecked, sid } from '../fixtures';

const level = (events: AnyJournalEvent[], requiresExplanation = true) =>
	computeMastery(OBJECTIVE, events, { requiresExplanation }).level;

/** Dos aciertos sin pistas en sesiones distintas (días 0 y 1). */
const solidEvents = () => [answered({ day: 0 }), answered({ day: 1 })];

describe('escalera de dominio', () => {
	it('unseen: sin eventos', () => {
		expect(level([])).toBe('unseen');
	});

	it('introduced: vio la explicación', () => {
		expect(level([introduced()])).toBe('introduced');
	});

	it('introduced: respondió un sondeo, aunque haya fallado', () => {
		expect(level([answered({ context: 'pretest', correct: false })])).toBe('introduced');
	});

	it('practicing: al menos un intento de práctica', () => {
		expect(level([introduced(), answered({ correct: false })])).toBe('practicing');
	});

	it('solid: dos aciertos sin pistas en sesiones distintas', () => {
		expect(level(solidEvents())).toBe('solid');
	});

	it('no es solid con dos aciertos en la misma sesión', () => {
		expect(level([answered({ day: 0 }), answered({ day: 0 })])).toBe('practicing');
	});

	it('no cuenta los aciertos con pistas', () => {
		expect(level([answered({ day: 0 }), answered({ day: 1, hintsUsed: 1 })])).toBe('practicing');
	});

	it('no cuenta los aciertos de sondeo', () => {
		expect(level([answered({ day: 0, context: 'pretest' }), answered({ day: 1 })])).toBe(
			'practicing'
		);
	});

	it('cuenta aciertos de práctica, repaso y desafío por igual', () => {
		expect(
			level([answered({ day: 0, context: 'challenge' }), answered({ day: 1, context: 'review' })])
		).toBe('solid');
	});

	it('no baja de nivel por fallar después de llegar a solid', () => {
		expect(level([...solidEvents(), answered({ day: 2, correct: false, confidence: 3 })])).toBe(
			'solid'
		);
	});

	describe('mastered', () => {
		const reviewAfter = (days: number) =>
			answered({ day: 1 + days, context: 'review', sessionId: sid('repaso') });

		it('solid + explicación aprobada + acierto en un repaso 7 días después del primer solid', () => {
			expect(
				level([...solidEvents(), selfChecked(3), reviewAfter(MASTERY_REVIEW_DELAY_DAYS)])
			).toBe('mastered');
		});

		it('no alcanza con un repaso antes de los 7 días', () => {
			expect(level([...solidEvents(), selfChecked(3), reviewAfter(6)])).toBe('solid');
		});

		it('el acierto tardío tiene que ser en contexto de repaso y sin pistas', () => {
			const practice = answered({ day: 9, context: 'practice' });
			const withHints = answered({ day: 9, context: 'review', hintsUsed: 1 });
			expect(level([...solidEvents(), selfChecked(3), practice, withHints])).toBe('solid');
		});

		it('exige la explicación aprobada: todos los ítems marcados', () => {
			expect(level([...solidEvents(), selfChecked(2), reviewAfter(8)])).toBe('solid');
		});

		it('la explicación puede llegar después del repaso', () => {
			expect(level([...solidEvents(), reviewAfter(8), selfChecked(3, 3, 9)])).toBe('mastered');
		});

		it('no exige explicación si el objetivo no tiene checklist', () => {
			expect(level([...solidEvents(), reviewAfter(8)], false)).toBe('mastered');
		});

		it('registra cuándo llegó a solid y a mastered', () => {
			const events = [...solidEvents(), selfChecked(3, 3, 1), reviewAfter(8)];
			const mastery = computeMastery(OBJECTIVE, events, { requiresExplanation: true });
			expect(mastery).toEqual({
				objectiveId: OBJECTIVE,
				level: 'mastered',
				solidAt: events[1]!.occurredAt,
				masteredAt: events[3]!.occurredAt
			});
		});
	});

	it('ordena los eventos por id antes de calcular', () => {
		const [first, second] = solidEvents();
		expect(
			computeMastery(OBJECTIVE, [second!, first!], { requiresExplanation: true }).solidAt
		).toBe(second!.occurredAt);
	});

	describe('diagnóstico', () => {
		const diagnostic = (payload: Parameters<typeof answered>[0] = {}) =>
			answered({ context: 'diagnostic', ...payload });

		it('acierto sin pistas con confianza ≥ 2 → practicing', () => {
			expect(level([diagnostic({ confidence: 2 })])).toBe('practicing');
			expect(level([diagnostic({ confidence: 3 })])).toBe('practicing');
		});

		it('error, acierto adivinando o con pistas → introduced', () => {
			expect(level([diagnostic({ correct: false })])).toBe('introduced');
			expect(level([diagnostic({ confidence: 1 })])).toBe('introduced');
			expect(level([diagnostic({ hintsUsed: 1 })])).toBe('introduced');
		});

		it('nunca llega a solid, aunque acierte en sesiones distintas', () => {
			expect(
				level([diagnostic({ day: 0, confidence: 3 }), diagnostic({ day: 1, confidence: 3 })])
			).toBe('practicing');
		});

		it('no cuenta como uno de los aciertos para solid', () => {
			expect(level([diagnostic({ day: 0 }), answered({ day: 1 })])).toBe('practicing');
			expect(level([diagnostic({ day: 0 }), answered({ day: 1 }), answered({ day: 2 })])).toBe(
				'solid'
			);
		});

		it('un prerrequisito introducido por el diagnóstico queda en introduced', () => {
			expect(level([introduced(0, 'diagnostic')])).toBe('introduced');
		});
	});

	it('lee eventos v1 igual que antes de la v2', () => {
		const v1 = { ...answered({ day: 0 }), schemaVersion: 1 };
		expect(level([v1, answered({ day: 1 })])).toBe('solid');
	});

	it('ignora eventos de otros objetivos', () => {
		expect(level([answered({ day: 0 }), answered({ day: 1, objectiveId: 'otro' as never })])).toBe(
			'practicing'
		);
	});
});

describe('isAtLeast', () => {
	it('compara niveles según el orden de la escalera', () => {
		expect(isAtLeast('mastered', 'solid')).toBe(true);
		expect(isAtLeast('solid', 'solid')).toBe(true);
		expect(isAtLeast('practicing', 'solid')).toBe(false);
	});
});

describe('isFading', () => {
	it('marca un objetivo solid o mastered cuya retención bajó del umbral', () => {
		const below = FADING_RETRIEVABILITY_THRESHOLD - 0.01;
		expect(isFading('solid', below)).toBe(true);
		expect(isFading('mastered', below)).toBe(true);
		expect(isFading('solid', FADING_RETRIEVABILITY_THRESHOLD)).toBe(false);
	});

	it('no aplica a objetivos que todavía no llegaron a solid', () => {
		expect(isFading('practicing', 0)).toBe(false);
	});
});

describe('tarjetas (autoevaluadas)', () => {
	const card = (day: number) => answered({ day, selfGraded: true });

	it('dejan el objetivo en practicing: nunca alcanzan solid', () => {
		expect(level([card(0), card(1), card(2)])).toBe('practicing');
	});

	it('no confirman mastered como repaso tardío', () => {
		const late = answered({ day: 30, context: 'review', selfGraded: true });
		expect(level([...solidEvents(), late], false)).toBe('solid');
	});
});
