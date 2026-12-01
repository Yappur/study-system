export interface Clock {
	now(): Date;
}

export const systemClock: Clock = {
	now: () => new Date()
};

export function fixedClock(at: Date | string): Clock {
	const ms = new Date(at).getTime();
	// Copia nueva en cada llamada: un Date es mutable y nadie debe poder alterar el reloj.
	return { now: () => new Date(ms) };
}
