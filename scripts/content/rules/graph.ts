import type { Territory } from '#lib/modules/knowledge/domain/territory.schema';
import { type Catalog, type Issue, issueFactory } from '../issues';

/** Id global de un objetivo: `<territory-id>:<id>`. */
function qualify(ref: string, territoryId: string): string {
	return ref.includes(':') ? ref : `${territoryId}:${ref}`;
}

/** Aristas «from → to» de todos los territorios del catálogo. */
function catalogEdges(catalog: Catalog): Map<string, string[]> {
	const edges = new Map<string, string[]>();
	for (const territory of catalog.values()) {
		for (const p of territory.prerequisites) {
			const from = qualify(p.from, territory.id);
			const list = edges.get(from) ?? [];
			list.push(qualify(p.to, territory.id));
			edges.set(from, list);
		}
	}
	return edges;
}

/**
 * Regla 4: los prerrequisitos forman un grafo acíclico, también entre territorios.
 * Un ciclo que cruza territorios se informa en cada territorio que participa.
 */
export function acyclicPrerequisites(territory: Territory, catalog: Catalog): Issue[] {
	const issue = issueFactory(territory.id, 4);
	const edges = catalogEdges(catalog);
	const state = new Map<string, 'visiting' | 'done'>();
	const cycles: string[][] = [];

	const visit = (node: string, stack: string[]) => {
		state.set(node, 'visiting');
		stack.push(node);
		for (const next of edges.get(node) ?? []) {
			if (state.get(next) === 'visiting') cycles.push([...stack.slice(stack.indexOf(next)), next]);
			else if (!state.has(next)) visit(next, stack);
		}
		stack.pop();
		state.set(node, 'done');
	};
	for (const node of [...edges.keys()].sort()) if (!state.has(node)) visit(node, []);

	const ownPrefix = `${territory.id}:`;
	return cycles
		.filter((cycle) => cycle.some((node) => node.startsWith(ownPrefix)))
		.map((cycle) => issue('prerequisites', `Ciclo de prerrequisitos: ${cycle.join(' → ')}.`));
}

/** Regla 5: todo objetivo tiene un prerrequisito o algún objetivo depende de él. */
export function noIsolatedObjectives(territory: Territory, catalog: Catalog): Issue[] {
	const issue = issueFactory(territory.id, 5);
	const connected = new Set<string>();
	for (const other of catalog.values()) {
		for (const p of other.prerequisites) {
			connected.add(qualify(p.from, other.id));
			connected.add(qualify(p.to, other.id));
		}
	}
	return territory.objectives.flatMap((o, i) =>
		o.deprecated || connected.has(qualify(o.id, territory.id))
			? []
			: [
					issue(
						`objectives[${i}]`,
						`El objetivo «${o.id}» está aislado: no tiene prerrequisitos ni dependientes.`
					)
				]
	);
}
