// La niebla del mapa 3D (ADR 0007). Cada zona tiene un «cubrimiento» de 0 (despejada) a 1 (bajo
// la niebla). Cuando una zona deja de estar bajo la niebla, su cubrimiento baja de a poco: la
// nube se disipa y el hexágono emerge. Funciones puras: la escena solo las aplica cuadro a cuadro.

import type { NodeState } from './node-state';

/** Qué tan rápido se acerca el cubrimiento a su meta, por segundo (~0,7 s para despejar). */
const SPEED = 3.5;
/** Por debajo de esta diferencia se da por llegado, para que la animación termine. */
const EPSILON = 0.01;

/** El cubrimiento al que tiende una zona: solo lo que sigue bloqueado queda bajo la niebla. */
export const coverTarget = (state: NodeState): 0 | 1 => (state === 'fog' ? 1 : 0);

/** Avanza el cubrimiento hacia su meta un cuadro de `delta` segundos. */
export function stepCover(current: number, target: number, delta: number): number {
	const next = current + (target - current) * Math.min(1, delta * SPEED);
	return Math.abs(target - next) < EPSILON ? target : next;
}

/**
 * El cubrimiento con el que arranca una zona al abrir el mapa. Si en la visita anterior seguía bajo
 * la niebla y ahora no, arranca cubierta para que la niebla se disipe a la vista: ese es el premio
 * por haber explorado. La primera vez que se ve el mapa no hay nada que revelar.
 */
export function startingCover(
	state: NodeState,
	id: string,
	previouslyFogged: ReadonlySet<string> | null
): number {
	return previouslyFogged?.has(id) ? 1 : coverTarget(state);
}
