import { gzipSync } from 'node:zlib';
import type {
	PublishedExercise,
	PublishedTerritory
} from '#lib/modules/knowledge/domain/published-territory';
import type { Territory } from '#lib/modules/knowledge/domain/territory.schema';
import { generateVariants } from './numeric-variants';

/** Presupuesto de architecture.md: tamaño de un territorio publicado (gzip). */
export const MAX_PUBLISHED_GZIP_BYTES = 300 * 1024;

/** Convierte un territorio ya validado a su forma publicada (variantes numéricas resueltas). */
export function publishTerritory(territory: Territory): PublishedTerritory {
	const exercises = territory.exercises.map((exercise): PublishedExercise => {
		if (exercise.type !== 'numeric') return exercise;
		const { params, answer, variants, commonWrongAnswers, ...rest } = exercise;
		const generated = generateVariants(exercise, territory.id);
		if (generated.errors.length > 0) {
			// validate debería haberlo frenado antes: es un error de programación, no de contenido.
			throw new Error(`No se pudo publicar ${exercise.id}: ${generated.errors.join(' ')}`);
		}
		return { ...rest, variants: generated.variants };
	});
	return { ...territory, exercises };
}

export function serializePublished(territory: PublishedTerritory): {
	json: string;
	gzipBytes: number;
} {
	const json = JSON.stringify(territory);
	return { json, gzipBytes: gzipSync(json).byteLength };
}
