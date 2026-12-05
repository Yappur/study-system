import type { MisconceptionId, TerritoryId } from '#lib/shared/kernel/ids';
import type { NumericExercise, Territory } from './territory.schema';

// Lo que content:build publica y la app carga. Difiere del formato fuente solo en los
// ejercicios numéricos: llegan con las variantes ya resueltas, porque la app no evalúa
// expresiones (territory-format.md).

export interface NumericVariant {
	variantId: string;
	prompt: string;
	hints: string[];
	answer: number;
	wrongAnswers: { answer: number; misconceptionId: MisconceptionId }[];
}

export type PublishedNumericExercise = Omit<
	NumericExercise,
	'params' | 'answer' | 'variants' | 'commonWrongAnswers'
> & { variants: NumericVariant[] };

export type PublishedExercise =
	| Exclude<Territory['exercises'][number], NumericExercise>
	| PublishedNumericExercise;

export type PublishedTerritory = Omit<Territory, 'exercises'> & {
	exercises: PublishedExercise[];
};

export interface PublishedCatalogEntry {
	id: TerritoryId;
	title: string;
	summary: string;
	/** Falta en un `index.json` guardado antes de que existieran las categorías. */
	category?: Territory['category'];
	version: number;
	status: Territory['status'];
	file: string;
}
