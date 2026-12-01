import { compile, type EvalFunction } from 'mathjs';
import type { NumericVariant } from '#lib/modules/knowledge/domain/published-territory';
import type { NumericExercise, NumericParam } from '#lib/modules/knowledge/domain/territory.schema';
import { seededRandomSource, seedFromString } from '#lib/shared/kernel/random-source';

const PLACEHOLDER = /\{(\w+)\}/g;
const MAX_VALUES_PER_PARAM = 10_000;
const ATTEMPTS_PER_VARIANT = 100;

export interface VariantGeneration {
	variants: NumericVariant[];
	errors: string[];
}

/**
 * Genera las variantes de un ejercicio numérico. La semilla sale del id del territorio y del
 * ejercicio: cada build produce exactamente las mismas variantes y los variantId del diario
 * de los usuarios siguen apuntando a los mismos números.
 */
export function generateVariants(
	exercise: NumericExercise,
	territoryId: string
): VariantGeneration {
	const errors: string[] = [];
	const names = Object.keys(exercise.params);

	for (const name of placeholders(exercise.prompt, ...exercise.hints)) {
		if (!names.includes(name)) errors.push(`El texto usa {${name}}, que no está en params.`);
	}
	for (const name of names) {
		if (!placeholders(exercise.prompt).includes(name))
			errors.push(`El parámetro «${name}» no aparece en el enunciado.`);
	}

	const valueLists = new Map<string, number[]>();
	for (const name of names) {
		const values = paramValues(exercise.params[name] as NumericParam);
		if (typeof values === 'string') errors.push(`Parámetro «${name}»: ${values}`);
		else valueLists.set(name, values);
	}

	const answer = tryCompile(exercise.answer, 'answer', errors);
	const wrong = (exercise.commonWrongAnswers ?? []).map((w, i) => ({
		misconceptionId: w.misconceptionId,
		expr: tryCompile(w.answer, `commonWrongAnswers[${i}]`, errors)
	}));
	if (errors.length > 0 || !answer) return { variants: [], errors };

	const scopes = pickScopes(valueLists, exercise.variants, `${territoryId}:${exercise.id}`);
	if (typeof scopes === 'string') return { variants: [], errors: [scopes] };

	const variants = scopes.flatMap((scope, index): NumericVariant[] => {
		const label = `variante ${index + 1} (${JSON.stringify(scope)})`;
		const value = evaluateFinite(answer, scope, `answer en ${label}`, errors);
		const wrongAnswers = wrong.flatMap(({ expr, misconceptionId }) => {
			const result = expr && evaluateFinite(expr, scope, `commonWrongAnswer en ${label}`, errors);
			return result === undefined ? [] : [{ answer: result, misconceptionId }];
		});
		if (value === undefined) return [];
		return [
			{
				variantId: `${exercise.id}#${index + 1}`,
				prompt: fill(exercise.prompt, scope),
				hints: exercise.hints.map((hint) => fill(hint, scope)),
				answer: value,
				wrongAnswers
			}
		];
	});
	return { variants, errors };
}

function placeholders(...texts: string[]): string[] {
	return [...new Set(texts.flatMap((t) => [...t.matchAll(PLACEHOLDER)].map((m) => m[1] ?? '')))];
}

function fill(text: string, scope: Record<string, number>): string {
	return text.replace(PLACEHOLDER, (match, name: string) =>
		name in scope ? String(scope[name]) : match
	);
}

function decimals(n: number): number {
	return (String(n).split('.')[1] ?? '').length;
}

function paramValues(param: NumericParam): number[] | string {
	if ('values' in param) return param.values;
	const { min, max, step } = param;
	if (max < min) return 'max es menor que min.';
	const count = Math.floor((max - min) / step + 1e-9) + 1;
	if (count > MAX_VALUES_PER_PARAM)
		return `genera ${count} valores; el máximo es ${MAX_VALUES_PER_PARAM}.`;
	// Redondear evita valores como 3.5000000000000004 por la aritmética de punto flotante.
	const places = Math.max(decimals(min), decimals(step));
	return Array.from({ length: count }, (_, k) => Number((min + k * step).toFixed(places)));
}

function pickScopes(
	valueLists: Map<string, number[]>,
	wanted: number,
	seed: string
): Record<string, number>[] | string {
	const total = [...valueLists.values()].reduce((acc, values) => acc * values.length, 1);
	if (total < wanted)
		return `Se piden ${wanted} variantes pero los parámetros solo permiten ${total} combinaciones.`;

	const random = seededRandomSource(seedFromString(seed));
	const seen = new Set<string>();
	const scopes: Record<string, number>[] = [];
	for (
		let attempt = 0;
		scopes.length < wanted && attempt < wanted * ATTEMPTS_PER_VARIANT;
		attempt++
	) {
		const scope = Object.fromEntries(
			[...valueLists].map(([name, values]) => [
				name,
				values[Math.floor(random.next() * values.length)] ?? 0
			])
		);
		const key = JSON.stringify(scope);
		if (!seen.has(key)) {
			seen.add(key);
			scopes.push(scope);
		}
	}
	return scopes.length === wanted
		? scopes
		: `No se pudieron generar ${wanted} variantes distintas.`;
}

type Compiled = EvalFunction;

function tryCompile(expression: string, label: string, errors: string[]): Compiled | undefined {
	try {
		return compile(expression);
	} catch (error) {
		errors.push(`${label}: expresión inválida «${expression}» (${(error as Error).message}).`);
		return undefined;
	}
}

function evaluateFinite(
	expr: Compiled,
	scope: Record<string, number>,
	label: string,
	errors: string[]
): number | undefined {
	try {
		const result: unknown = expr.evaluate({ ...scope });
		if (typeof result === 'number' && Number.isFinite(result)) return result;
		errors.push(`${label}: el resultado no es un número real finito (${String(result)}).`);
	} catch (error) {
		errors.push(`${label}: ${(error as Error).message}.`);
	}
	return undefined;
}
