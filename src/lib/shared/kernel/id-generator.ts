import type { Clock } from './clock';
import type { Uuid } from './ids';
import type { RandomSource } from './random-source';

export interface IdGenerator {
	next(): Uuid;
}

const MAX_COUNTER = 0xfff;

/**
 * UUIDv7 (RFC 9562): 48 bits de milisegundos, versión, 12 bits de contador, variante y 62 bits
 * aleatorios. El contador hace que los ids generados en el mismo milisegundo sigan ordenados
 * (método 1 de la RFC): el diario de progress depende de que ordenar por id sea ordenar por tiempo.
 */
export function uuidV7Generator(clock: Clock, random: RandomSource): IdGenerator {
	let lastMs = -1;
	let counter = 0;

	return {
		next() {
			let ms = clock.now().getTime();
			if (ms > lastMs) {
				// Arranca en la mitad baja para dejar lugar a incrementos dentro del mismo ms.
				counter = Math.floor(random.next() * 0x800);
			} else {
				// Mismo ms o reloj que retrocedió: nunca generar un id menor que el anterior.
				ms = lastMs;
				counter++;
				if (counter > MAX_COUNTER) {
					ms++;
					counter = 0;
				}
			}
			lastMs = ms;
			return formatUuidV7(ms, counter, randomBytes(random, 8));
		}
	};
}

export function formatUuidV7(ms: number, counter: number, tail: Uint8Array): Uuid {
	const bytes = new Uint8Array(16);
	let time = ms;
	for (let i = 5; i >= 0; i--) {
		bytes[i] = time % 256;
		time = Math.floor(time / 256);
	}
	bytes[6] = 0x70 | ((counter >> 8) & 0x0f);
	bytes[7] = counter & 0xff;
	bytes.set(tail.subarray(0, 8), 8);
	bytes[8] = 0x80 | ((tail[0] ?? 0) & 0x3f);

	const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}` as Uuid;
}

function randomBytes(random: RandomSource, length: number): Uint8Array {
	return Uint8Array.from({ length }, () => Math.floor(random.next() * 256));
}
