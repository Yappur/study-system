// Reglas de arquitectura: docs/02-architecture/architecture.md y docs/01-product/modules.md.
// Las excepciones (Valibot en el dominio de knowledge, composition/ y scripts/content/)
// están justificadas en architecture.md → «Excepciones a la regla de dependencias».

const MODULES = 'src/lib/modules/';

// Qué APIs públicas de otros módulos puede usar cada módulo (flechas de modules.md).
const allowedModuleDeps = {
	knowledge: [],
	practice: ['knowledge'],
	progress: ['knowledge'],
	assist: ['knowledge'],
	review: ['progress'],
	study: ['knowledge', 'practice', 'progress', 'review'],
	motivation: ['knowledge', 'progress', 'review'],
	account: ['progress']
};

const moduleDependencyRules = Object.entries(allowedModuleDeps).map(([module, allowed]) => ({
	name: `module-deps-${module}`,
	severity: 'error',
	comment: `${module} solo puede usar: ${allowed.join(', ') || 'ningún módulo'} (modules.md).`,
	from: { path: `^${MODULES}${module}/` },
	to: {
		path: `^${MODULES}`,
		pathNot: [`^${MODULES}(${[module, ...allowed].join('|')})/`]
	}
}));

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
	forbidden: [
		{
			name: 'no-circular',
			severity: 'error',
			comment: 'Los ciclos entre archivos o módulos están prohibidos.',
			from: {},
			to: { circular: true }
		},
		...moduleDependencyRules,
		{
			name: 'module-public-api-only',
			severity: 'error',
			comment: 'Un módulo usa a otro solo a través de su index.ts.',
			from: { path: `^(${MODULES}[^/]+/)` },
			to: {
				path: `^${MODULES}[^/]+/.+`,
				pathNot: ['^$1', `^${MODULES}[^/]+/index\\.ts$`]
			}
		},
		{
			name: 'outside-public-api-only',
			severity: 'error',
			comment:
				'Fuera de los módulos solo se importa su index.ts (salvo composition/ y scripts/content/).',
			from: { pathNot: [`^${MODULES}`, '^src/lib/composition/', '^scripts/content/'] },
			to: {
				path: `^${MODULES}[^/]+/.+`,
				pathNot: [`^${MODULES}[^/]+/index\\.ts$`]
			}
		},
		{
			name: 'content-scripts-only-knowledge-domain',
			severity: 'error',
			comment: 'scripts/content/ solo puede leer el dominio de knowledge (esquema del territorio).',
			from: { path: '^scripts/content/' },
			to: {
				path: `^${MODULES}`,
				pathNot: [`^${MODULES}knowledge/domain/`, `^${MODULES}[^/]+/index\\.ts$`]
			}
		},
		{
			name: 'domain-is-pure',
			severity: 'error',
			comment:
				'El dominio solo importa su propio dominio y shared/kernel. Valibot se permite solo en knowledge.',
			from: { path: `^(${MODULES}[^/]+/)domain/` },
			to: {
				pathNot: ['^$1domain/', '^src/lib/shared/kernel/', '^node_modules/valibot/']
			}
		},
		{
			name: 'valibot-only-in-knowledge-domain',
			severity: 'error',
			comment: 'La excepción de Valibot vale solo para el esquema del territorio.',
			from: { path: `^${MODULES}[^/]+/domain/`, pathNot: `^${MODULES}knowledge/domain/` },
			to: { path: '^node_modules/valibot/' }
		},
		{
			name: 'application-no-infrastructure-or-ui',
			severity: 'error',
			comment: 'application no conoce adaptadores, componentes ni Svelte.',
			from: { path: `^${MODULES}[^/]+/application/` },
			to: {
				path: [
					`^${MODULES}[^/]+/(infrastructure|ui)/`,
					'^node_modules/(svelte|@sveltejs)/',
					'\\.svelte$'
				]
			}
		},
		{
			name: 'infrastructure-no-ui',
			severity: 'error',
			from: { path: `^${MODULES}[^/]+/infrastructure/` },
			to: { path: `^${MODULES}[^/]+/ui/` }
		},
		{
			name: 'ui-no-infrastructure',
			severity: 'error',
			comment: 'La UI recibe los casos de uso ya armados desde la raíz de composición.',
			from: { path: `^${MODULES}[^/]+/ui/` },
			to: { path: `^${MODULES}[^/]+/infrastructure/` }
		},
		{
			name: 'shared-does-not-know-modules',
			severity: 'error',
			from: { path: '^src/lib/shared/' },
			to: { path: [`^${MODULES}`, '^src/lib/composition/'] }
		},
		{
			name: 'kernel-is-pure',
			severity: 'error',
			comment: 'shared/kernel es TypeScript puro: sin librerías ni otras carpetas.',
			from: { path: '^src/lib/shared/kernel/' },
			to: { pathNot: '^src/lib/shared/kernel/' }
		},
		{
			name: 'only-composition-and-tests-wire-composition',
			severity: 'error',
			comment: 'Solo las rutas y los tests obtienen dependencias de la raíz de composición.',
			from: { pathNot: ['^src/routes/', '^src/lib/composition/', '^src/hooks', '\\.test\\.ts$'] },
			to: { path: '^src/lib/composition/' }
		}
	],
	options: {
		doNotFollow: { path: 'node_modules' },
		exclude: { path: ['^\\.svelte-kit/', '^node_modules/'] },
		tsPreCompilationDeps: true,
		tsConfig: { fileName: 'tsconfig.json' },
		enhancedResolveOptions: {
			exportsFields: ['exports'],
			conditionNames: ['import', 'require', 'node', 'default', 'types'],
			extensions: ['.ts', '.js', '.svelte', '.json'],
			mainFields: ['module', 'main', 'types']
		},
		skipAnalysisNotInRules: true
	}
};
