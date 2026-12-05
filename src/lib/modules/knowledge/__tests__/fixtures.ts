import type { ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import type { PublishedTerritory } from '../domain/published-territory';
import type { Concept, Objective } from '../domain/territory.schema';

export const oid = (id: string) => id as ObjectiveId;
export const tid = (id: string) => id as TerritoryId;

export function concept(id: string): Concept {
	return {
		id,
		title: id,
		summary: 'Resumen.',
		whyItMatters: 'Importa.',
		explanations: { intuition: 'a', analogy: 'b', example: 'c', formal: 'd', limits: 'e' }
	};
}

export function objective(
	id: string,
	conceptId: string,
	extra: Partial<Objective> = {}
): Objective {
	return { id: oid(id), conceptId, statement: `Objetivo ${id}.`, level: 'apply', ...extra };
}

/**
 * Grafo de prueba (flechas = prerrequisito obligatorio salvo que se indique):
 *
 *   externo:base ─► sumar ─► multiplicar ─► potenciar
 *                     │                        ▲
 *                     └──── (recomendado) ─────┘
 *   viejo (deprecated) ─► restar
 */
export function sampleTerritory(overrides: Partial<PublishedTerritory> = {}): PublishedTerritory {
	return {
		id: tid('aritmetica'),
		title: 'Aritmética',
		summary: 'Operaciones básicas.',
		category: 'matematica',
		version: 1,
		status: 'published',
		concepts: [concept('suma'), concept('producto'), concept('potencia'), concept('resta')],
		objectives: [
			objective('sumar', 'suma'),
			objective('multiplicar', 'producto'),
			objective('potenciar', 'potencia'),
			objective('restar', 'resta'),
			objective('viejo', 'resta', { deprecated: true })
		],
		prerequisites: [
			{ from: oid('externo:base'), to: oid('sumar'), strength: 'required', reason: 'r' },
			{ from: oid('sumar'), to: oid('multiplicar'), strength: 'required', reason: 'r' },
			{ from: oid('multiplicar'), to: oid('potenciar'), strength: 'required', reason: 'r' },
			{ from: oid('sumar'), to: oid('potenciar'), strength: 'recommended', reason: 'r' },
			{ from: oid('viejo'), to: oid('restar'), strength: 'required', reason: 'r' }
		],
		relations: [{ from: 'suma', to: 'resta', type: 'related_to' }],
		misconceptions: [],
		exercises: [],
		sources: [],
		...overrides
	};
}
