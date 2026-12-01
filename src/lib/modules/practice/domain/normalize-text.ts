import type { ShortTextExercise } from './exercise';

export function normalizeText(text: string, rules: ShortTextExercise['normalize']): string {
	let result = text.trim();
	if (rules.case) result = result.toLocaleLowerCase('es');
	// NFD separa cada letra de su tilde; la tilde queda como marca combinable y se borra.
	if (rules.accents) result = result.normalize('NFD').replace(/\p{M}/gu, '');
	if (rules.spaces) result = result.replace(/\s+/g, '');
	return result;
}
