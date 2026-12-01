import { describe, expect, it } from 'vitest';
import type { PublishedTerritory } from '../../domain/published-territory';
import { makeStaticContentSource } from '../../infrastructure/static-content-source';
import { sampleTerritory, tid } from '../fixtures';
import { describeContentSourceContract } from './content-source.contract';

/** Simula la carpeta `static/content` que genera content:build, servida por HTTP. */
function publishedFiles(territories: PublishedTerritory[]): Map<string, unknown> {
	const files = new Map<string, unknown>();
	files.set(
		'/content/index.json',
		territories.map(({ id, title, summary, version, status }) => ({
			id,
			title,
			summary,
			version,
			status,
			file: `territories/${id}.json`
		}))
	);
	for (const territory of territories)
		files.set(`/content/territories/${territory.id}.json`, territory);
	return files;
}

function fakeFetch(files: Map<string, unknown>): typeof fetch {
	return async (input) => {
		const path = String(input);
		if (!files.has(path)) return new Response('', { status: 404 });
		const body = files.get(path);
		return new Response(typeof body === 'string' ? body : JSON.stringify(body));
	};
}

const make = (territories: PublishedTerritory[]) =>
	makeStaticContentSource({ fetch: fakeFetch(publishedFiles(territories)), baseUrl: '/content/' });

describeContentSourceContract('StaticContentSource', make);

describe('StaticContentSource', () => {
	it('informa unavailable si no hay red', async () => {
		const source = makeStaticContentSource({
			fetch: async () => {
				throw new TypeError('Failed to fetch');
			},
			baseUrl: '/content'
		});
		expect(await source.getCatalog()).toEqual({ ok: false, error: 'unavailable' });
	});

	it('informa unavailable si el servidor responde con error', async () => {
		const source = makeStaticContentSource({
			fetch: async () => new Response('', { status: 500 }),
			baseUrl: '/content'
		});
		expect(await source.getCatalog()).toEqual({ ok: false, error: 'unavailable' });
	});

	it('informa invalid si el archivo no es JSON o no tiene la forma publicada', async () => {
		const files = publishedFiles([sampleTerritory()]);
		files.set('/content/territories/aritmetica.json', { id: 'aritmetica' });
		const broken = makeStaticContentSource({ fetch: fakeFetch(files), baseUrl: '/content' });
		expect(await broken.getTerritory(tid('aritmetica'))).toEqual({ ok: false, error: 'invalid' });

		files.set('/content/index.json', 'esto no es json');
		expect(await broken.getCatalog()).toEqual({ ok: false, error: 'invalid' });
	});
});
