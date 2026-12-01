import type { OrderingExercise } from './exercise';

/**
 * Orden en que se presentan los elementos de un ejercicio de ordenar. Si el contenido ya los
 * trae en el orden correcto se rotan: si no, el ejercicio se respondería sin pensar.
 */
export function startingOrder(exercise: OrderingExercise): string[] {
	const order = exercise.items.map((item) => item.id);
	const solved = order.every((id, i) => id === exercise.correctOrder[i]);
	return solved && order.length > 1 ? [...order.slice(1), ...order.slice(0, 1)] : order;
}
