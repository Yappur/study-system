const NUMBER = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/**
 * Interpreta un número escrito por el usuario. Acepta coma o punto decimal (en español se usa
 * la coma) y rechaza separadores de miles: «1.234» sería ambiguo entre 1234 y 1,234.
 */
export function parseNumber(text: string): number | null {
	const trimmed = text.trim();
	if (!NUMBER.test(trimmed)) return null;
	return Number(trimmed.replace(',', '.'));
}
