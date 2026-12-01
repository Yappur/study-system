import type { TerritoryId } from '#lib/shared/kernel/ids';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import type { ContentError, ContentSource } from '../application/ports/content-source.port';
import type { PublishedCatalogEntry, PublishedTerritory } from '../domain/published-territory';

export interface StaticContentSourceDeps {
	fetch: typeof fetch;
	/** Carpeta donde content:build publica `index.json` y `territories/` (en la app: `/content`). */
	baseUrl: string;
}

/**
 * Lee el contenido que publica `pnpm content:build`. El contenido se validó entero en build;
 * acá solo se comprueba la forma mínima para detectar un archivo roto o de otra versión.
 */
export function makeStaticContentSource({
	fetch,
	baseUrl
}: StaticContentSourceDeps): ContentSource {
	const url = (path: string) => `${baseUrl.replace(/\/$/, '')}/${path}`;

	async function readJson(path: string): Promise<Result<unknown, ContentError>> {
		let response: Response;
		try {
			response = await fetch(url(path));
		} catch {
			return err('unavailable');
		}
		if (response.status === 404) return err('not-found');
		if (!response.ok) return err('unavailable');
		try {
			return ok(await response.json());
		} catch {
			return err('invalid');
		}
	}

	async function getCatalog(): Promise<Result<PublishedCatalogEntry[], ContentError>> {
		const data = await readJson('index.json');
		if (!data.ok) return data.error === 'not-found' ? err('unavailable') : data;
		return Array.isArray(data.value) && data.value.every(isCatalogEntry)
			? ok(data.value)
			: err('invalid');
	}

	async function getTerritory(id: TerritoryId): Promise<Result<PublishedTerritory, ContentError>> {
		const catalog = await getCatalog();
		if (!catalog.ok) return catalog;
		const entry = catalog.value.find((e) => e.id === id);
		if (!entry) return err('not-found');

		const data = await readJson(entry.file);
		if (!data.ok) return data;
		return isTerritory(data.value, id) ? ok(data.value) : err('invalid');
	}

	return { getCatalog, getTerritory };
}

const TERRITORY_LISTS = [
	'concepts',
	'objectives',
	'prerequisites',
	'relations',
	'misconceptions',
	'exercises',
	'sources'
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isCatalogEntry(value: unknown): value is PublishedCatalogEntry {
	return (
		isRecord(value) &&
		typeof value.id === 'string' &&
		typeof value.file === 'string' &&
		typeof value.status === 'string'
	);
}

function isTerritory(value: unknown, id: TerritoryId): value is PublishedTerritory {
	if (!isRecord(value) || value.id !== id) return false;
	return TERRITORY_LISTS.every((key) => Array.isArray(value[key]));
}
