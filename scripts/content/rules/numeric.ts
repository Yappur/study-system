import type { NumericVariant } from '#lib/modules/knowledge/domain/published-territory';
import type { Territory } from '#lib/modules/knowledge/domain/territory.schema';
import { type Issue, issueFactory } from '../issues';
import { generateVariants } from '../numeric-variants';
import { containsPhrase } from './pedagogy';

/** Error relativo, salvo cuando el valor esperado es 0 (ahí el relativo no está definido). */
export function withinTolerance(actual: number, expected: number, tolerance: number): boolean {
	const diff = Math.abs(actual - expected);
	return expected === 0 ? diff <= tolerance : diff / Math.abs(expected) <= tolerance;
}

/** Reglas 12 y 13, y la parte numérica de la regla 10. */
export function numericQuality(territory: Territory): Issue[] {
	const evaluates = issueFactory(territory.id, 12);
	const distinct = issueFactory(territory.id, 13);
	const hints = issueFactory(territory.id, 10);

	return territory.exercises.flatMap((e, i) => {
		if (e.type !== 'numeric') return [];
		const path = `exercises[${i}]`;
		const { variants, errors } = generateVariants(e, territory.id);
		const issues = errors.map((message) => evaluates(path, message));

		for (const variant of variants) {
			for (const wrong of variant.wrongAnswers) {
				if (withinTolerance(wrong.answer, variant.answer, e.tolerance)) {
					issues.push(
						distinct(
							`${path}.commonWrongAnswers`,
							`En ${variant.variantId}, la respuesta del error «${wrong.misconceptionId}» coincide con la correcta (${variant.answer}).`
						)
					);
				}
			}
			const leak = leakedHint(variant);
			if (leak !== undefined) {
				issues.push(
					hints(
						`${path}.hints[${leak}]`,
						`En ${variant.variantId}, la pista revela la respuesta (${variant.answer}).`
					)
				);
			}
		}
		return issues;
	});
}

function leakedHint(variant: NumericVariant): number | undefined {
	const rounded = String(Number(variant.answer.toFixed(2)));
	const forms = [rounded, rounded.replace('.', ',')];
	// Si el número ya está en el enunciado es un dato, no la respuesta: evita falsos positivos.
	if (forms.some((form) => containsPhrase(variant.prompt, form))) return undefined;
	const index = variant.hints
		.slice(0, -1)
		.findIndex((hint) => forms.some((form) => containsPhrase(hint, form)));
	return index === -1 ? undefined : index;
}
