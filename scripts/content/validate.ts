import { formatIssue } from './issues';
import { loadSources } from './load-sources';
import { hasErrors, validateCatalog } from './validate-catalog';

const sources = await loadSources();
const { catalog, issues } = validateCatalog(sources);

for (const issue of issues) console.log(formatIssue(issue));

const errors = issues.filter((issue) => issue.severity === 'error').length;
const warnings = issues.length - errors;
console.log(
	`\n${sources.length} territorio(s) leído(s), ${catalog.size} con esquema válido · ${errors} error(es), ${warnings} aviso(s).`
);

if (hasErrors(issues)) process.exit(1);
