import type { AnswerOf, Verdict } from '../answer';
import type { Exercise, ExerciseType, PracticeItem } from '../exercise';

export type ItemOf<T extends ExerciseType> = Omit<PracticeItem, 'exercise'> & {
	exercise: Extract<Exercise, { type: T }>;
};

export type Checker<T extends ExerciseType> = (item: ItemOf<T>, answer: AnswerOf<T>) => Verdict;
