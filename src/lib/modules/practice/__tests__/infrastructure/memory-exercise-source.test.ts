import { makeMemoryExerciseSource } from '../../infrastructure/memory-exercise-source';
import { describeExerciseSourceContract } from './exercise-source.contract';

describeExerciseSourceContract('MemoryExerciseSource', (objectives) =>
	makeMemoryExerciseSource(
		new Map(
			objectives.map(({ id, checklist, exercises, misconceptions }) => [
				id,
				checklist ? { exercises, misconceptions, checklist } : { exercises, misconceptions }
			])
		)
	)
);
