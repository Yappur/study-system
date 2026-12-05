import * as v from 'valibot';
import type { ExerciseId, MisconceptionId, ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';

// Formato fuente de un territorio (docs/03-content/territory-format.md). Las reglas que cruzan
// elementos (referencias, grafo, pedagogía) no van acá: las aplica scripts/content.

export const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Un prerrequisito puede venir de otro territorio: `<territory-id>:<id>`.
export const OBJECTIVE_REF = /^(?:[a-z0-9]+(?:-[a-z0-9]+)*:)?[a-z0-9]+(?:-[a-z0-9]+)*$/;

const text = v.pipe(v.string(), v.trim(), v.nonEmpty());
const id = v.pipe(v.string(), v.regex(KEBAB_CASE, 'El id debe estar en kebab-case sin tildes.'));
const objectiveRef = v.pipe(
	v.string(),
	v.regex(OBJECTIVE_REF, 'La referencia debe ser <id> o <territory-id>:<id> en kebab-case.')
);

// Los ids marcados solo existen en el tipo: en el JSON siguen siendo strings.
const territoryId = v.pipe(
	id,
	v.transform((s) => s as TerritoryId)
);
const objectiveId = v.pipe(
	id,
	v.transform((s) => s as ObjectiveId)
);
const objectiveRefId = v.pipe(
	objectiveRef,
	v.transform((s) => s as ObjectiveId)
);
const exerciseId = v.pipe(
	id,
	v.transform((s) => s as ExerciseId)
);
const misconceptionId = v.pipe(
	id,
	v.transform((s) => s as MisconceptionId)
);

const needsReview = v.optional(v.boolean());

export const TERRITORY_STATUSES = ['draft', 'reviewed', 'published'] as const;
// Lista cerrada: sumar una categoría es agregarla acá y ponerle nombre en shared/i18n.
export const TERRITORY_CATEGORIES = ['matematica', 'programacion', 'medicina'] as const;
export const OBJECTIVE_LEVELS = ['remember', 'understand', 'apply', 'transfer'] as const;
export const EXERCISE_CONTEXTS = ['pretest', 'practice', 'review', 'challenge'] as const;
export const RELATION_TYPES = [
	'part_of',
	'applies_to',
	'related_to',
	'shares_foundations_with',
	'derived_from'
] as const;
export const SOURCE_KINDS = ['book', 'article', 'website', 'video', 'course', 'other'] as const;

export const ConceptSchema = v.strictObject({
	id,
	title: text,
	summary: text,
	whyItMatters: text,
	explanations: v.strictObject({
		intuition: v.string(),
		analogy: v.string(),
		example: v.string(),
		formal: v.string(),
		limits: v.string()
	}),
	needsReview
});

export const ObjectiveSchema = v.strictObject({
	id: objectiveId,
	conceptId: id,
	statement: text,
	level: v.picklist(OBJECTIVE_LEVELS),
	explainChecklist: v.optional(v.array(text)),
	deprecated: v.optional(v.boolean()),
	needsReview
});

export const PrerequisiteSchema = v.strictObject({
	from: objectiveRefId,
	to: objectiveId,
	strength: v.picklist(['required', 'recommended']),
	reason: text
});

export const RelationSchema = v.strictObject({
	from: id,
	to: id,
	type: v.picklist(RELATION_TYPES)
});

export const MisconceptionSchema = v.strictObject({
	id: misconceptionId,
	objectiveId,
	description: text,
	correction: text,
	needsReview
});

const exerciseBase = {
	id: exerciseId,
	objectiveId,
	contexts: v.pipe(v.array(v.picklist(EXERCISE_CONTEXTS)), v.minLength(1)),
	prompt: text,
	hints: v.array(text),
	needsReview
};

const numericParam = v.union([
	v.strictObject({ min: v.number(), max: v.number(), step: v.pipe(v.number(), v.gtValue(0)) }),
	v.strictObject({ values: v.pipe(v.array(v.number()), v.minLength(1)) })
]);

export const ExerciseSchema = v.variant('type', [
	v.strictObject({
		...exerciseBase,
		type: v.literal('single_choice'),
		options: v.pipe(
			v.array(v.strictObject({ id, text, misconceptionId: v.optional(misconceptionId) })),
			v.minLength(2)
		),
		correctOptionId: id
	}),
	v.strictObject({
		...exerciseBase,
		type: v.literal('numeric'),
		params: v.record(v.pipe(v.string(), v.regex(/^[a-z]\w*$/i)), numericParam),
		answer: text,
		tolerance: v.pipe(v.number(), v.minValue(0)),
		unit: v.optional(text),
		variants: v.pipe(v.number(), v.integer(), v.minValue(1)),
		commonWrongAnswers: v.optional(
			v.array(v.strictObject({ answer: text, misconceptionId: misconceptionId }))
		)
	}),
	v.strictObject({
		...exerciseBase,
		type: v.literal('short_text'),
		acceptedAnswers: v.pipe(v.array(text), v.minLength(1)),
		// true = esa diferencia se ignora al comparar (mayúsculas, tildes, espacios).
		normalize: v.strictObject({ case: v.boolean(), accents: v.boolean(), spaces: v.boolean() })
	}),
	v.strictObject({
		...exerciseBase,
		type: v.literal('ordering'),
		items: v.pipe(v.array(v.strictObject({ id, text })), v.minLength(2)),
		correctOrder: v.array(id)
	}),
	v.strictObject({ ...exerciseBase, type: v.literal('explain') }),
	// `prompt` es el frente de la tarjeta.
	v.strictObject({ ...exerciseBase, type: v.literal('flashcard'), back: text })
]);

export const SourceSchema = v.strictObject({
	id,
	title: text,
	author: v.optional(text),
	url: v.optional(v.pipe(v.string(), v.url())),
	kind: v.picklist(SOURCE_KINDS)
});

export const TerritorySchema = v.strictObject({
	id: territoryId,
	title: text,
	summary: text,
	category: v.picklist(TERRITORY_CATEGORIES),
	version: v.pipe(v.number(), v.integer(), v.minValue(1)),
	status: v.picklist(TERRITORY_STATUSES),
	concepts: v.pipe(v.array(ConceptSchema), v.minLength(1)),
	objectives: v.pipe(v.array(ObjectiveSchema), v.minLength(1)),
	prerequisites: v.array(PrerequisiteSchema),
	relations: v.array(RelationSchema),
	misconceptions: v.array(MisconceptionSchema),
	exercises: v.array(ExerciseSchema),
	sources: v.array(SourceSchema)
});

export type Territory = v.InferOutput<typeof TerritorySchema>;
export type Concept = v.InferOutput<typeof ConceptSchema>;
export type Objective = v.InferOutput<typeof ObjectiveSchema>;
export type Prerequisite = v.InferOutput<typeof PrerequisiteSchema>;
export type Misconception = v.InferOutput<typeof MisconceptionSchema>;
export type Exercise = v.InferOutput<typeof ExerciseSchema>;
export type NumericExercise = Extract<Exercise, { type: 'numeric' }>;
export type NumericParam = v.InferOutput<typeof numericParam>;
export type TerritoryCategory = (typeof TERRITORY_CATEGORIES)[number];
export type ObjectiveLevel = (typeof OBJECTIVE_LEVELS)[number];
export type ExerciseContext = (typeof EXERCISE_CONTEXTS)[number];
