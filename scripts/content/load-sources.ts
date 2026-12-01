import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SourceFile } from './validate-catalog';

export const TERRITORIES_DIR = join('content', 'territories');

export async function loadSources(dir = TERRITORIES_DIR): Promise<SourceFile[]> {
	const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
	const folders = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);

	return Promise.all(
		folders.sort().map(async (folder) => {
			const file = join(dir, folder, 'territory.json');
			const text = await readFile(file, 'utf8');
			try {
				return { folder, data: JSON.parse(text) as unknown };
			} catch (error) {
				throw new Error(`${file} no es JSON válido: ${(error as Error).message}`);
			}
		})
	);
}
