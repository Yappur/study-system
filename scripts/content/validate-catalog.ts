import * as v from 'valibot';
import { type Territory, TerritorySchema } from '#lib/modules/knowledge/domain/territory.schema';
import type { Catalog, Issue, Rule } from './issues';
import { acyclicPrerequisites, noIsolatedObjectives } from './rules/graph';
import { numericQuality } from './rules/numeric';
import {
	completeExplanations,
	distractorsHaveMisconceptions,
	flashcardShape,
	hintLadder,
	objectiveCoverage
} from './rules/pedagogy';
import { referencesExist, uniqueAcrossCatalog, uniqueIds } from './rules/structure';

export interface SourceFile {
	/** Carpeta del territorio: debe coincidir con su id. */
	folder: string;
	data: unknown;
}

export interface CatalogValidation {
	catalog: Catalog;
	issues: Issue[];
}

const RULES: Rule[] = [
	uniqueIds,
	referencesExist,
	uniqueAcrossCatalog,
	acyclicPrerequisites,
	noIsolatedObjectives,
	objectiveCoverage,
	distractorsHaveMisconceptions,
	hintLadder,
	flashcardShape,
	completeExplanations,
	numericQuality
];

/**
 * Valida todos los territorios juntos: las reglas 3, 4 y 14 necesitan ver los demás territorios.
 * Las reglas 2 a 14 solo corren sobre los que cumplen el esquema (regla 1).
 */
export function validateCatalog(files: SourceFile[]): CatalogValidation {
	const issues: Issue[] = [];
	const catalog = new Map<string, Territory>();

	for (const file of files) {
		const parsed = v.safeParse(TerritorySchema, file.data);
		if (!parsed.success) {
			for (const problem of parsed.issues) {
				issues.push({
					territoryId: file.folder,
					rule: 1,
					path: v.getDotPath(problem) ?? '(raíz)',
					message: problem.message,
					severity: 'error'
				});
			}
			continue;
		}
		const territory = parsed.output;
		if (territory.id !== file.folder) {
			issues.push({
				territoryId: file.folder,
				rule: 1,
				path: 'id',
				message: `El id «${territory.id}» no coincide con la carpeta «${file.folder}».`,
				severity: 'error'
			});
			continue;
		}
		catalog.set(territory.id, territory);
	}

	for (const territory of catalog.values()) {
		for (const rule of RULES) issues.push(...rule(territory, catalog));
	}
	return { catalog, issues };
}

export function hasErrors(issues: Issue[]): boolean {
	return issues.some((issue) => issue.severity === 'error');
}
