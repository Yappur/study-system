import type { Territory } from '#lib/modules/knowledge/domain/territory.schema';

export type Severity = 'error' | 'warning';

export interface Issue {
	territoryId: string;
	/** Número de regla de territory-format.md (1 a 14). 0 = presupuesto de performance. */
	rule: number;
	path: string;
	message: string;
	severity: Severity;
}

/** Todos los territorios del repo, indexados por id: las reglas 3, 4 y 14 cruzan territorios. */
export type Catalog = ReadonlyMap<string, Territory>;

export type Rule = (territory: Territory, catalog: Catalog) => Issue[];

export function issueFactory(territoryId: string, rule: number) {
	return (path: string, message: string, severity: Severity = 'error'): Issue => ({
		territoryId,
		rule,
		path,
		message,
		severity
	});
}

export function formatIssue(issue: Issue): string {
	const level = issue.severity === 'error' ? 'ERROR' : 'AVISO';
	return `${level} [${issue.territoryId}] regla ${issue.rule} · ${issue.path}: ${issue.message}`;
}
