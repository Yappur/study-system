import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PublishedCatalogEntry } from '#lib/modules/knowledge/domain/published-territory';
import { formatIssue } from './issues';
import { loadSources } from './load-sources';
import {
	MAX_PUBLISHED_GZIP_BYTES,
	publishTerritory,
	serializePublished
} from './publish-territory';
import { hasErrors, validateCatalog } from './validate-catalog';

// static/ se sirve tal cual y el service worker lo cachea; la carpeta está en .gitignore
// porque es un artefacto de build, no contenido fuente.
const OUTPUT_DIR = join('static', 'content');

const { catalog, issues } = validateCatalog(await loadSources());
for (const issue of issues) console.log(formatIssue(issue));
if (hasErrors(issues)) {
	console.error('\nHay errores de validación: no se publica nada.');
	process.exit(1);
}

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(join(OUTPUT_DIR, 'territories'), { recursive: true });

const index: PublishedCatalogEntry[] = [];
let overBudget = false;

for (const territory of catalog.values()) {
	const { json, gzipBytes } = serializePublished(publishTerritory(territory));
	const file = `territories/${territory.id}.json`;
	await writeFile(join(OUTPUT_DIR, file), json);

	const { id, title, summary, category, version, status } = territory;
	index.push({ id, title, summary, category, version, status, file });

	const kb = (gzipBytes / 1024).toFixed(1);
	if (gzipBytes > MAX_PUBLISHED_GZIP_BYTES) {
		overBudget = true;
		console.error(
			`ERROR [${id}] presupuesto: ${kb} KB gzip supera ${MAX_PUBLISHED_GZIP_BYTES / 1024} KB.`
		);
	} else {
		console.log(`✔ ${id} (${status}) → ${file} · ${kb} KB gzip`);
	}
}

await writeFile(join(OUTPUT_DIR, 'index.json'), JSON.stringify(index));
console.log(`\n${index.length} territorio(s) publicado(s) en ${OUTPUT_DIR}.`);
if (overBudget) process.exit(1);
