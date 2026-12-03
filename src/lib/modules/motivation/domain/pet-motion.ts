// Cómo se mueve el compañero sobre el mapa 3D (ADR 0007). Los modelos no tienen esqueleto ni
// animaciones, así que todo es movimiento del cuerpo entero: se desplaza, se estira y se aplasta,
// gira y respira. Cada función recibe el avance de 0 a 1 (o el tiempo) y devuelve la pose; la
// escena solo la aplica. Son puras para poder probarlas.

import type { NodeState } from './node-state';

/** Lo que dura un salto entre dos hexágonos vecinos. */
export const HOP_SECONDS = 0.55;
/** Lo que dura la celebración. */
export const CELEBRATE_SECONDS = 1.3;
/** Sin tocar el mapa durante tanto tiempo, el compañero se echa a descansar. */
export const REST_AFTER_SECONDS = 15;
/** Y mucho después se queda quieto del todo: el mapa deja de redibujarse hasta que alguien lo toque. */
export const SLEEP_AFTER_SECONDS = 45;

export interface Pose {
	/** Cuánto se separa del suelo, en radios de hexágono. */
	lift: number;
	/** Giro sobre el eje vertical, en radianes. */
	yaw: number;
	/** Escala vertical: más de 1 estirado, menos de 1 aplastado. */
	squash: number;
	/** Inclinación hacia adelante, en radianes. */
	pitch: number;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** El compañero solo camina por donde ya despejó: nunca se mete en la niebla. */
export const isWalkable = (state: NodeState) => state !== 'fog';

/** Salto en arco hacia el hexágono vecino: sube estirándose y se aplasta un poco al caer. */
export function hopPose(progress: number): Pose {
	const t = clamp01(progress);
	const landing = 0.85;
	const squash =
		t < landing
			? 1 + 0.12 * Math.sin((Math.PI * t) / landing)
			: 1 - 0.14 * Math.sin((Math.PI * (t - landing)) / (1 - landing));
	return { lift: 0.9 * Math.sin(Math.PI * t), yaw: 0, squash, pitch: 0.12 * Math.sin(Math.PI * t) };
}

/** Celebración: dos saltos con una vuelta entera, aplastándose al tocar el suelo. */
export function celebratePose(progress: number): Pose {
	const t = clamp01(progress);
	const jump = Math.abs(Math.sin(2 * Math.PI * t));
	const grounded = 1 - jump;
	return {
		lift: 0.85 * jump,
		yaw: 2 * Math.PI * easeInOut(t),
		squash: 1 + 0.1 * jump - 0.12 * grounded ** 6,
		pitch: 0
	};
}

/** Respiración: un vaivén chico del cuerpo. Descansando es más lenta y más profunda, y se agacha. */
export function restingPose(seconds: number, resting: boolean): Pose {
	if (resting) {
		return { lift: 0, yaw: 0, squash: 0.9 + 0.015 * Math.sin(seconds * 1.3), pitch: 0.14 };
	}
	return { lift: 0, yaw: 0, squash: 1 + 0.02 * Math.sin(seconds * 2.4), pitch: 0 };
}

/** Qué hace el compañero según cuánto hace que nadie toca el mapa. */
export function idleStage(secondsQuiet: number): 'awake' | 'resting' | 'asleep' {
	if (secondsQuiet >= SLEEP_AFTER_SECONDS) return 'asleep';
	return secondsQuiet >= REST_AFTER_SECONDS ? 'resting' : 'awake';
}
