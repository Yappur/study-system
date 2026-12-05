/** Lo que el filtro mira de una isla. */
export interface FilterableIsland {
	title: string;
	summary: string;
	category?: string | undefined;
}

export interface IslandQuery {
	text: string;
	/** null = todas. */
	category: string | null;
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Filtra por categoría y por palabras en el título o el resumen, sin distinguir mayúsculas ni
 * tildes. Cada palabra tiene que aparecer, en cualquier orden.
 */
export function filterIslands<T>(
	items: readonly T[],
	{ text, category }: IslandQuery,
	islandOf: (item: T) => FilterableIsland
): T[] {
	const words = plain(text).split(/\s+/).filter(Boolean);
	return items.filter((item) => {
		const island = islandOf(item);
		if (category && island.category !== category) return false;
		const haystack = plain(`${island.title} ${island.summary}`);
		return words.every((word) => haystack.includes(word));
	});
}
