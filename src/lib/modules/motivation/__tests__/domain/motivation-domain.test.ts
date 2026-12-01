import { describe, expect, it } from 'vitest';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import { COLUMN_GAP, LAYER_GAP, layoutMap } from '../../domain/map-layout';
import { nodeState } from '../../domain/node-state';
import { addDays, computeStreak, pauseRange } from '../../domain/streak';

const oid = (id: string) => id as ObjectiveId;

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

describe('layoutMap', () => {
	//   a ─► b ─► d
	//   a ─► c
	const layout = layoutMap({
		objectives: [oid('a'), oid('b'), oid('c'), oid('d')],
		edges: [
			{ from: oid('a'), to: oid('b'), required: true },
			{ from: oid('a'), to: oid('c'), required: false },
			{ from: oid('b'), to: oid('d'), required: true },
			{ from: oid('externo'), to: oid('a'), required: true }
		]
	});
	const node = (id: string) => layout.nodes.find((n) => n.objectiveId === id);

	it('ubica cada objetivo en la capa de su profundidad, con las bases arriba', () => {
		expect(layout.nodes.map((n) => [n.objectiveId, n.layer])).toEqual([
			['a', 0],
			['b', 1],
			['c', 1],
			['d', 2]
		]);
		expect((node('d')?.y ?? 0) - (node('a')?.y ?? 0)).toBe(2 * LAYER_GAP);
	});

	it('centra cada capa y separa los objetivos de una misma capa', () => {
		expect((node('c')?.x ?? 0) - (node('b')?.x ?? 0)).toBe(COLUMN_GAP);
		expect(node('a')?.x).toBe(layout.width / 2);
	});

	it('anota qué requiere y qué desbloquea cada objetivo, ignorando los externos', () => {
		expect(node('a')).toMatchObject({ requires: [], unlocks: ['b', 'c'] });
		expect(node('d')).toMatchObject({ requires: ['b'], unlocks: [] });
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
