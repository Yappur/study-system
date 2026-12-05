import { describe, expect, it } from 'vitest';
import { activeMisconceptions } from '../../domain/active-misconceptions';
import {
	computeCalibration,
	EXPECTED_ACCURACY,
	MIN_CALIBRATION_ANSWERS
} from '../../domain/calibration';
import { isMirage, pendingMirages } from '../../domain/mirage';
import { answered, mid, oid } from '../fixtures';

describe('isMirage', () => {
	it('un error con confianza 3 es un espejismo', () => {
		expect(isMirage(answered({ correct: false, confidence: 3 }))).toBe(true);
		expect(isMirage(answered({ correct: false, confidence: 2 }))).toBe(false);
		expect(isMirage(answered({ correct: true, confidence: 3 }))).toBe(false);
	});
});

describe('pendingMirages', () => {
	it('lista los objetivos con un espejismo todavía no corregido', () => {
		const mirage = answered({ day: 0, correct: false, confidence: 3 });
		expect(pendingMirages([mirage])).toEqual([
			{ objectiveId: mirage.payload.objectiveId, occurredAt: mirage.occurredAt }
		]);
	});

	it('un acierto posterior sin pistas corrige el espejismo', () => {
		const events = [answered({ day: 0, correct: false, confidence: 3 }), answered({ day: 1 })];
		expect(pendingMirages(events)).toEqual([]);
	});

	it('un acierto con pistas no alcanza para corregirlo', () => {
		const events = [
			answered({ day: 0, correct: false, confidence: 3 }),
			answered({ day: 1, hintsUsed: 2 })
		];
		expect(pendingMirages(events)).toHaveLength(1);
	});

	it('informa el espejismo más reciente de cada objetivo', () => {
		// El orden lo da el id, así que el espejismo anterior se crea primero.
		const earlier = answered({ day: 0, correct: false, confidence: 3 });
		const later = answered({ day: 2, correct: false, confidence: 3 });
		expect(pendingMirages([earlier, later])).toEqual([
			{ objectiveId: later.payload.objectiveId, occurredAt: later.occurredAt }
		]);
	});
});

describe('activeMisconceptions', () => {
	const typical = (day: number, confidence: 1 | 2 | 3 = 2) =>
		answered({ day, correct: false, confidence, misconceptionId: mid('seno-adyacente') });

	it('registra cada error típico detectado con su cantidad y si fue espejismo', () => {
		const first = typical(0);
		const second = typical(1, 3);
		expect(activeMisconceptions([first, second])).toEqual([
			{
				misconceptionId: 'seno-adyacente',
				objectiveId: first.payload.objectiveId,
				occurrences: 2,
				lastDetectedAt: second.occurredAt,
				mirage: true
			}
		]);
	});

	it('se desactiva con un acierto posterior sin pistas del mismo objetivo', () => {
		expect(activeMisconceptions([typical(0), answered({ day: 1 })])).toEqual([]);
	});

	it('un acierto en otro objetivo no lo desactiva', () => {
		const other = answered({ day: 1, objectiveId: oid('otro') });
		expect(activeMisconceptions([typical(0), other])).toHaveLength(1);
	});
});

describe('computeCalibration', () => {
	/** `total` respuestas con la misma confianza, de las cuales `correct` son aciertos. */
	const many = (total: number, correct: number, confidence: 1 | 2 | 3 = 2) =>
		Array.from({ length: total }, (_, i) => answered({ confidence, correct: i < correct }));

	it('con menos de 20 respuestas informa datos insuficientes y cuántas faltan', () => {
		expect(computeCalibration([])).toMatchObject({ status: 'insufficient-data', missing: 20 });
		const result = computeCalibration(many(MIN_CALIBRATION_ANSWERS - 1, 10));
		expect(result).toMatchObject({ status: 'insufficient-data', answers: 19, missing: 1 });
		expect('score' in result).toBe(false);
	});

	it('desde 20 respuestas calcula el puntaje', () => {
		expect(computeCalibration(many(MIN_CALIBRATION_ANSWERS, 14)).status).toBe('ok');
	});

	it('agrupa las respuestas por confianza con su tasa de aciertos', () => {
		const result = computeCalibration([
			answered({ confidence: 3, correct: true }),
			answered({ confidence: 3, correct: false }),
			answered({ confidence: 1, correct: false })
		]);
		expect(result.answers).toBe(3);
		expect(result.buckets).toEqual([
			{ confidence: 1, answers: 1, correct: 0, accuracy: 0, expected: EXPECTED_ACCURACY[1] },
			{ confidence: 2, answers: 0, correct: 0, accuracy: null, expected: EXPECTED_ACCURACY[2] },
			{ confidence: 3, answers: 2, correct: 1, accuracy: 0.5, expected: EXPECTED_ACCURACY[3] }
		]);
	});

	it('agrupa por confianza aunque todavía no haya datos suficientes para el puntaje', () => {
		expect(computeCalibration([answered({ confidence: 1 })]).buckets[0]).toMatchObject({
			answers: 1,
			correct: 1
		});
	});

	const scoreOf = (answers: ReturnType<typeof many>) => {
		const result = computeCalibration(answers);
		return result.status === 'ok' ? result.score : null;
	};

	it('da puntaje 1 cuando cada nivel de confianza acierta lo que promete', () => {
		// Confianza 2 promete 70 %: 14 de 20.
		expect(scoreOf(many(20, 14))).toBeCloseTo(1);
	});

	it('baja el puntaje según cuánto se aleja cada nivel de lo que promete, ponderado', () => {
		// Confianza 3 promete 95 % y acierta 50 %: desvío 0,45 en todas las respuestas.
		expect(scoreOf(many(20, 10, 3))).toBeCloseTo(0.55);
		// 20 con confianza 3 (desvío 0,45) y 20 con confianza 2 bien calibradas (desvío 0).
		expect(scoreOf([...many(20, 10, 3), ...many(20, 14, 2)])).toBeCloseTo(1 - 0.45 / 2);
	});
});

describe('respuestas autoevaluadas', () => {
	it('no cuentan para la calibración', () => {
		expect(computeCalibration([answered({ selfGraded: true })]).answers).toBe(0);
	});

	it('un fallo seguro es un espejismo y un acierto autoevaluado no lo corrige', () => {
		const events = [
			answered({ correct: false, confidence: 3, selfGraded: true }),
			answered({ selfGraded: true })
		];
		expect(pendingMirages(events)).toHaveLength(1);
	});
});
