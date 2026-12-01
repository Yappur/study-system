export interface RandomSource {
	/** Número en [0, 1). */
	next(): number;
}

export const cryptoRandomSource: RandomSource = {
	next() {
		const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
		return value / 2 ** 32;
	}
};

/**
 * Generador determinista (mulberry32): la misma semilla produce siempre la misma secuencia.
 * Sirve para tests y para que content:build genere las mismas variantes en cada build.
 * No es criptográficamente seguro.
 */
export function seededRandomSource(seed: number): RandomSource {
	let state = seed >>> 0;
	return {
		next() {
			state = (state + 0x6d2b79f5) >>> 0;
			let t = state;
			t = Math.imul(t ^ (t >>> 15), t | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
		}
	};
}

/** Convierte un texto en una semilla estable (FNV-1a de 32 bits). */
export function seedFromString(text: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return hash >>> 0;
}
