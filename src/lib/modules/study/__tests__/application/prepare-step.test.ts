import { describe, expect, it } from 'vitest';
import type { ExerciseContext, ExerciseType } from '#lib/modules/practice';
import { ok } from '#lib/shared/kernel/result';
import { makePrepareStep } from '../../application/prepare-step.use-case';
import { startSessionState } from '../../domain/session';
import { GRADOS } from '../fixtures';

/** Los tipos de ejercicio que pide prepareStep para un paso de ese contexto. */
async function requestedTypes(context: ExerciseContext) {
	const requested: (readonly ExerciseType[] | undefined)[] = [];
	const prepareStep = makePrepareStep({
		getObjective: (async () => ok({})) as never,
		pickExercise: (async (_id: unknown, options: { types?: readonly ExerciseType[] }) => {
			requested.push(options.types);
			return { ok: false, error: 'not-found' };
		}) as never
	});
	const step = { phase: 'learn', kind: 'exercise', objectiveId: GRADOS, context } as const;
	await prepareStep(startSessionState('s', '2026-12-01', { steps: [step] } as never));
	return requested.flatMap((types) => types ?? []);
}

describe('prepareStep y las tarjetas', () => {
	it.each(['practice', 'review'] as const)('las ofrece en %s', async (context) => {
		expect(await requestedTypes(context)).toContain('flashcard');
	});

	it.each(['pretest', 'challenge'] as const)('no las ofrece en %s', async (context) => {
		expect(await requestedTypes(context)).not.toContain('flashcard');
	});
});
