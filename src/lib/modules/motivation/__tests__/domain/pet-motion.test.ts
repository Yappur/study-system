import { describe, expect, it } from 'vitest';
import { newlyWon } from '../../domain/celebration';
import {
	celebratePose,
	hopPose,
	idleStage,
	isWalkable,
	REST_AFTER_SECONDS,
	restingPose,
	SLEEP_AFTER_SECONDS
} from '../../domain/pet-motion';

describe('hopPose', () => {
	it('starts and ends on the ground', () => {
		expect(hopPose(0).lift).toBeCloseTo(0);
		expect(hopPose(1).lift).toBeCloseTo(0);
	});

	it('is highest in the middle and stretches while in the air', () => {
		const middle = hopPose(0.5);
		expect(middle.lift).toBeGreaterThan(hopPose(0.2).lift);
		expect(middle.squash).toBeGreaterThan(1);
	});

	it('squashes a little when it lands', () => {
		expect(hopPose(0.93).squash).toBeLessThan(1);
	});

	it('clamps a progress outside 0 to 1', () => {
		expect(hopPose(-1)).toEqual(hopPose(0));
		expect(hopPose(2).lift).toBeCloseTo(0);
	});
});

describe('celebratePose', () => {
	it('jumps twice and turns around once', () => {
		const lifts = [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((t) => celebratePose(t).lift);
		expect(Math.max(...lifts)).toBeGreaterThan(0.7);
		expect(celebratePose(0.25).lift).toBeGreaterThan(celebratePose(0.5).lift);
		expect(celebratePose(1).yaw).toBeCloseTo(2 * Math.PI);
		expect(celebratePose(0).yaw).toBeCloseTo(0);
	});

	it('ends back on the ground', () => {
		expect(celebratePose(1).lift).toBeCloseTo(0);
	});
});

describe('restingPose', () => {
	it('breathes a little when awake', () => {
		const values = [0, 0.4, 0.8, 1.2].map((t) => restingPose(t, false).squash);
		expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.01);
		expect(Math.abs(restingPose(0.3, false).pitch)).toBe(0);
	});

	it('crouches and leans when resting', () => {
		const pose = restingPose(0, true);
		expect(pose.squash).toBeLessThan(0.95);
		expect(pose.pitch).toBeGreaterThan(0);
	});
});

describe('idleStage', () => {
	it('goes from awake to resting to asleep as time passes', () => {
		expect(idleStage(0)).toBe('awake');
		expect(idleStage(REST_AFTER_SECONDS)).toBe('resting');
		expect(idleStage(SLEEP_AFTER_SECONDS - 1)).toBe('resting');
		expect(idleStage(SLEEP_AFTER_SECONDS)).toBe('asleep');
	});
});

describe('isWalkable', () => {
	it('never lets the companion into the fog', () => {
		expect(isWalkable('fog')).toBe(false);
		for (const state of ['open', 'progress', 'conquered', 'eroding'] as const) {
			expect(isWalkable(state)).toBe(true);
		}
	});
});

describe('newlyWon', () => {
	const zones = [
		{ conceptId: 'a', state: 'conquered' as const },
		{ conceptId: 'b', state: 'conquered' as const },
		{ conceptId: 'c', state: 'progress' as const }
	];

	it('lists the zones conquered since the last visit', () => {
		expect(newlyWon(zones, new Set(['a']))).toEqual(['b']);
	});

	it('celebrates nothing the first time the island is seen', () => {
		expect(newlyWon(zones, null)).toEqual([]);
	});

	it('celebrates nothing when there is nothing new', () => {
		expect(newlyWon(zones, new Set(['a', 'b']))).toEqual([]);
	});
});
