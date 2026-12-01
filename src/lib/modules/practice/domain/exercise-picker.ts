import type { ExerciseId } from '#lib/shared/kernel/ids';
import type { RandomSource } from '#lib/shared/kernel/random-source';
import type { Exercise, ExerciseContext, ExerciseType, NumericVariant } from './exercise';

export interface PickOptions {
	context: ExerciseContext;
	/** Ejercicios a evitar, por ejemplo los ya vistos en la sesión o en el último repaso. */
	exclude?: readonly ExerciseId[];
	/** Tipos aceptados (todos si se omite): la sesión separa la explicación libre del resto. */
	types?: readonly ExerciseType[];
}

export interface PickedExercise {
	exercise: Exercise;
	variant?: NumericVariant;
}

/**
 * Elige al azar un ejercicio apto para el contexto. Si todos están excluidos repite uno: es
 * mejor repetir que dejar al usuario sin práctica, y en un numérico cambia la variante.
 */
export function pickExercise(
	exercises: readonly Exercise[],
	{ context, exclude = [], types }: PickOptions,
	random: RandomSource
): PickedExercise | null {
	const suitable = exercises.filter(
		(exercise) =>
			exercise.contexts.includes(context) && (types === undefined || types.includes(exercise.type))
	);
	const fresh = suitable.filter((exercise) => !exclude.includes(exercise.id));
	const exercise = pick(fresh.length > 0 ? fresh : suitable, random);
	if (!exercise) return null;
	if (exercise.type !== 'numeric') return { exercise };

	const variant = pick(exercise.variants, random);
	return variant ? { exercise, variant } : { exercise };
}

function pick<T>(list: readonly T[], random: RandomSource): T | undefined {
	return list[Math.floor(random.next() * list.length)];
}
