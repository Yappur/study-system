import { beforeAll, describe, expect, it } from 'vitest';
import type { Scheduler } from '../../application/ports/scheduler.port';

const DAY = 24 * 60 * 60 * 1000;
const T0 = new Date('2026-12-01T10:00:00.000Z');
const plusDays = (from: Date, days: number) => new Date(from.getTime() + days * DAY);
const intervalDays = (from: Date, due: Date) => (due.getTime() - from.getTime()) / DAY;

/** Lo que cualquier algoritmo de repaso tiene que cumplir para que review funcione igual. */
export function describeSchedulerContract(
	name: string,
	make: () => Scheduler | Promise<Scheduler>
) {
	describe(`${name} (contrato Scheduler)`, () => {
		let scheduler: Scheduler;
		beforeAll(async () => {
			scheduler = await make();
		});

		it('la primera calificación agenda el repaso en el futuro', () => {
			expect(scheduler.next(null, 'good', T0).due.getTime()).toBeGreaterThan(T0.getTime());
		});

		it('Again vence antes que Hard, Hard antes que Good y Good antes que Easy', () => {
			const due = (['again', 'hard', 'good', 'easy'] as const).map((r) =>
				scheduler.next(null, r, T0).due.getTime()
			);
			expect(due).toEqual([...due].sort((a, b) => a - b));
			expect(new Set(due).size).toBe(4);
		});

		it('acertar a tiempo alarga el intervalo siguiente', () => {
			const first = scheduler.next(null, 'good', T0);
			const second = scheduler.next(first.state, 'good', first.due);
			expect(intervalDays(first.due, second.due)).toBeGreaterThan(intervalDays(T0, first.due));
		});

		it('la retención está entre 0 y 1, es alta al repasar y baja con el tiempo', () => {
			const { state, due } = scheduler.next(null, 'good', T0);
			const values = [T0, due, plusDays(due, 10), plusDays(due, 100)].map((at) =>
				scheduler.retrievability(state, at)
			);
			for (const value of values) {
				expect(value).toBeGreaterThanOrEqual(0);
				expect(value).toBeLessThanOrEqual(1);
			}
			expect(values[0]).toBeGreaterThan(0.95);
			expect(values).toEqual([...values].sort((a, b) => b - a));
			// Al vencer, la retención está cerca del objetivo de 0,9.
			expect(values[1]).toBeGreaterThan(0.85);
			expect(values[1]).toBeLessThan(0.95);
		});

		it('es determinista: las mismas entradas dan el mismo resultado', () => {
			const a = scheduler.next(null, 'hard', T0);
			const b = scheduler.next(null, 'hard', T0);
			expect(b).toEqual(a);
		});

		it('el estado sobrevive a guardarse como JSON', () => {
			const first = scheduler.next(null, 'good', T0);
			const stored = JSON.parse(JSON.stringify(first.state));
			const at = plusDays(first.due, 2);
			expect(scheduler.next(stored, 'easy', at)).toEqual(scheduler.next(first.state, 'easy', at));
			expect(scheduler.retrievability(stored, at)).toBe(scheduler.retrievability(first.state, at));
		});
	});
}
