import { describe, expect, it } from 'vitest';
import { HEX_SIZE, layoutHexMap, zoneDepths } from '../../domain/hex-layout';
import { nodeState, zoneState } from '../../domain/node-state';
import { addDays, computeStreak, pauseRange } from '../../domain/streak';

describe('nodeState', () => {
	it('lo bloqueado y sin ver queda en la niebla; lo desbloqueado, disponible', () => {
		expect(nodeState({ level: 'unseen', unlocked: false, fading: false })).toBe('fog');
		expect(nodeState({ level: 'unseen', unlocked: true, fading: false })).toBe('open');
	});

	it('lo ya visto nunca vuelve a la niebla', () => {
		expect(nodeState({ level: 'introduced', unlocked: false, fading: false })).toBe('progress');
		expect(nodeState({ level: 'practicing', unlocked: true, fading: false })).toBe('progress');
	});

	it('solid y mastered están conquistados, salvo que se estén desvaneciendo', () => {
		expect(nodeState({ level: 'solid', unlocked: true, fading: false })).toBe('conquered');
		expect(nodeState({ level: 'mastered', unlocked: true, fading: false })).toBe('conquered');
		expect(nodeState({ level: 'solid', unlocked: true, fading: true })).toBe('eroding');
	});
});

describe('zoneState', () => {
	it('conquista la zona solo si todos sus objetivos están conquistados', () => {
		expect(zoneState(['conquered', 'conquered'])).toBe('conquered');
		expect(zoneState(['conquered', 'progress'])).toBe('progress');
	});

	it('una zona conquistada con un objetivo que se desvanece se está borrando', () => {
		expect(zoneState(['conquered', 'eroding'])).toBe('eroding');
	});

	it('cualquier evidencia la deja en curso; sin evidencia, por explorar o en la niebla', () => {
		expect(zoneState(['eroding', 'open'])).toBe('progress');
		expect(zoneState(['open', 'fog'])).toBe('open');
		expect(zoneState(['fog', 'fog'])).toBe('fog');
		expect(zoneState([])).toBe('fog');
	});
});

describe('zoneDepths', () => {
	it('toma la profundidad del objetivo menos profundo e ignora los externos', () => {
		// a1 ─► b1 ─► c1, a1 ─► c2: la zona c queda a profundidad 1 por c2.
		const zoneOf = new Map([
			['a1', 'a'],
			['b1', 'b'],
			['c1', 'c'],
			['c2', 'c']
		]);
		const depth = zoneDepths({
			zoneOf,
			edges: [
				{ from: 'a1', to: 'b1' },
				{ from: 'b1', to: 'c1' },
				{ from: 'a1', to: 'c2' },
				{ from: 'externo', to: 'a1' }
			]
		});
		expect([...depth]).toEqual([
			['a', 0],
			['b', 1],
			['c', 1]
		]);
	});
});

describe('layoutHexMap', () => {
	const zones = ['r1', 'r2', 'm1', 'm2', 'm3', 'h1', 'h2'];
	const depth = new Map([
		['r1', 0],
		['r2', 0],
		['m1', 1],
		['m2', 1],
		['m3', 1],
		['h1', 2],
		['h2', 2]
	]);
	const layout = layoutHexMap({ zones, depth });
	const at = (id: string) => layout.positions.get(id) ?? { x: Number.NaN, y: Number.NaN };
	// Distancia a la esquina de abajo a la izquierda, donde van las raíces.
	const far = (id: string) => Math.hypot(at(id).x, layout.height - at(id).y);

	it('ubica cada zona en un hexágono propio de la grilla', () => {
		const keys = zones.map((id) => `${at(id).x},${at(id).y}`);
		expect(new Set(keys).size).toBe(zones.length);
		const cells = new Set(layout.cells.map((c) => `${c.x},${c.y}`));
		for (const key of keys) expect(cells.has(key)).toBe(true);
	});

	it('cada nivel de prerrequisitos queda más lejos de las raíces', () => {
		const maxOf = (ids: string[]) => Math.max(...ids.map(far));
		const minOf = (ids: string[]) => Math.min(...ids.map(far));
		expect(maxOf(['r1', 'r2'])).toBeLessThan(minOf(['m1', 'm2', 'm3']));
		expect(maxOf(['m1', 'm2', 'm3'])).toBeLessThanOrEqual(minOf(['h1', 'h2']));
	});

	it('deja mar alrededor y es determinista', () => {
		expect(layout.cells.length).toBeGreaterThan(zones.length);
		expect(layoutHexMap({ zones, depth })).toEqual(layout);
	});

	it('los hexágonos vecinos de una fila están a un ancho de distancia', () => {
		const row = layout.cells.filter((c) => c.y === layout.cells[0]?.y).map((c) => c.x);
		expect(row[1]! - row[0]!).toBeCloseTo(Math.sqrt(3) * HEX_SIZE, 1);
	});
});

describe('computeStreak', () => {
	const today = '2026-12-10';

	it('cuenta días seguidos con estudio, incluido hoy', () => {
		const streak = computeStreak({
			studyDays: ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-05'],
			pauses: [],
			today
		});
		expect(streak).toEqual({ days: 3, studiedToday: true, pausedUntil: null });
	});

	it('hoy sin estudiar todavía no corta la racha', () => {
		const streak = computeStreak({ studyDays: ['2026-12-08', '2026-12-09'], pauses: [], today });
		expect(streak).toMatchObject({ days: 2, studiedToday: false });
	});

	it('un día salteado la corta', () => {
		expect(computeStreak({ studyDays: ['2026-12-07', '2026-12-08'], pauses: [], today }).days).toBe(
			0
		);
	});

	it('los días en pausa no la cortan ni suman', () => {
		const streak = computeStreak({
			studyDays: ['2026-12-05', '2026-12-06', '2026-12-10'],
			pauses: [{ from: '2026-12-07', until: '2026-12-09' }],
			today
		});
		expect(streak.days).toBe(3);
	});

	it('informa hasta cuándo dura la pausa en curso', () => {
		const streak = computeStreak({
			studyDays: ['2026-12-09'],
			pauses: [{ from: '2026-12-10', until: '2026-12-12' }],
			today
		});
		expect(streak).toEqual({ days: 1, studiedToday: false, pausedUntil: '2026-12-12' });
	});

	it('una pausa de tres días incluye hoy', () => {
		expect(pauseRange(today, 3)).toEqual({ from: '2026-12-10', until: '2026-12-12' });
		expect(pauseRange(today, 0)).toEqual({ from: today, until: today });
	});

	it('suma días a una fecha cruzando meses y años', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
	});
});
