import type { Territory } from '#lib/modules/knowledge/domain/territory.schema';
import { type Catalog, type Issue, issueFactory } from '../issues';

/** Regla 2: ids únicos en todo el territorio (entre todos los tipos de elemento). */
export function uniqueIds(territory: Territory): Issue[] {
	const issue = issueFactory(territory.id, 2);
	const issues: Issue[] = [];
	const seen = new Map<string, string>();

	const groups = {
		concepts: territory.concepts,
		objectives: territory.objectives,
		misconceptions: territory.misconceptions,
		exercises: territory.exercises,
		sources: territory.sources
	};
	for (const [group, elements] of Object.entries(groups)) {
		elements.forEach((element, index) => {
			const path = `${group}[${index}].id`;
			const previous = seen.get(element.id);
			if (previous) issues.push(issue(path, `«${element.id}» ya se usa en ${previous}.`));
			else seen.set(element.id, path);
		});
	}

	territory.exercises.forEach((exercise, index) => {
		const inner =
			exercise.type === 'single_choice'
				? exercise.options
				: exercise.type === 'ordering'
					? exercise.items
					: [];
		const ids = inner.map((element) => element.id);
		const repeated = ids.filter((value, i) => ids.indexOf(value) !== i);
		for (const value of new Set(repeated)) {
			issues.push(issue(`exercises[${index}]`, `El id interno «${value}» está repetido.`));
		}
	});

	return issues;
}

/** Regla 3: toda referencia existe. */
export function referencesExist(territory: Territory, catalog: Catalog): Issue[] {
	const issue = issueFactory(territory.id, 3);
	const issues: Issue[] = [];
	const concepts = new Set(territory.concepts.map((c) => c.id));
	const objectives = new Map(territory.objectives.map((o) => [o.id as string, o]));
	const misconceptions = new Set<string>(territory.misconceptions.map((m) => m.id));

	const expect = (ok: boolean, path: string, message: string) => {
		if (!ok) issues.push(issue(path, message));
	};

	territory.objectives.forEach((o, i) => {
		expect(
			concepts.has(o.conceptId),
			`objectives[${i}].conceptId`,
			`No existe el concepto «${o.conceptId}».`
		);
	});

	territory.prerequisites.forEach((p, i) => {
		const path = `prerequisites[${i}]`;
		expect(
			objectives.has(p.to),
			`${path}.to`,
			`No existe el objetivo «${p.to}» en este territorio.`
		);
		const external = checkObjectiveRef(p.from, territory.id, objectives, catalog);
		if (external) issues.push(issue(`${path}.from`, external.message, external.severity));
	});

	territory.relations.forEach((r, i) => {
		expect(concepts.has(r.from), `relations[${i}].from`, `No existe el concepto «${r.from}».`);
		expect(concepts.has(r.to), `relations[${i}].to`, `No existe el concepto «${r.to}».`);
	});

	territory.misconceptions.forEach((m, i) => {
		expect(
			objectives.has(m.objectiveId),
			`misconceptions[${i}].objectiveId`,
			`No existe el objetivo «${m.objectiveId}».`
		);
	});

	territory.exercises.forEach((e, i) => {
		const path = `exercises[${i}]`;
		const objective = objectives.get(e.objectiveId);
		expect(Boolean(objective), `${path}.objectiveId`, `No existe el objetivo «${e.objectiveId}».`);
		const missingMisconception = (id: string, at: string) =>
			expect(misconceptions.has(id), at, `No existe el error típico «${id}».`);

		switch (e.type) {
			case 'single_choice':
				expect(
					e.options.some((o) => o.id === e.correctOptionId),
					`${path}.correctOptionId`,
					`No existe la opción «${e.correctOptionId}».`
				);
				e.options.forEach((o, j) => {
					if (o.misconceptionId)
						missingMisconception(o.misconceptionId, `${path}.options[${j}].misconceptionId`);
				});
				break;
			case 'numeric':
				e.commonWrongAnswers?.forEach((w, j) => {
					missingMisconception(
						w.misconceptionId,
						`${path}.commonWrongAnswers[${j}].misconceptionId`
					);
				});
				break;
			case 'ordering': {
				const items = e.items.map((item) => item.id).sort();
				const order = [...e.correctOrder].sort();
				expect(
					items.join() === order.join(),
					`${path}.correctOrder`,
					'Debe contener cada id de items exactamente una vez.'
				);
				break;
			}
			case 'explain':
				expect(
					!objective || Boolean(objective.explainChecklist?.length),
					`${path}.objectiveId`,
					'Un ejercicio explain necesita que su objetivo tenga explainChecklist.'
				);
				break;
		}
	});

	return issues;
}

/**
 * Regla 14: los ids de objetivos y ejercicios son únicos en todo el catálogo. El diario del
 * usuario los guarda sin territorio, así que una repetición mezclaría el progreso de dos objetivos.
 */
export function uniqueAcrossCatalog(territory: Territory, catalog: Catalog): Issue[] {
	const issue = issueFactory(territory.id, 14);
	const owners = new Map<string, string>();
	for (const other of catalog.values()) {
		if (other.id === territory.id) continue;
		for (const element of [...other.objectives, ...other.exercises])
			owners.set(element.id, other.id);
	}

	const issues: Issue[] = [];
	const check = (group: string, elements: { id: string }[]) => {
		elements.forEach((element, index) => {
			const owner = owners.get(element.id);
			if (owner)
				issues.push(issue(`${group}[${index}].id`, `«${element.id}» ya se usa en «${owner}».`));
		});
	};
	check('objectives', territory.objectives);
	check('exercises', territory.exercises);
	return issues;
}

function checkObjectiveRef(
	ref: string,
	ownTerritoryId: string,
	ownObjectives: ReadonlyMap<string, unknown>,
	catalog: Catalog
): { message: string; severity: 'error' | 'warning' } | undefined {
	const [territoryId, objectiveId] = ref.includes(':') ? ref.split(':') : [ownTerritoryId, ref];
	if (!territoryId || !objectiveId)
		return { message: `Referencia inválida «${ref}».`, severity: 'error' };

	if (territoryId === ownTerritoryId) {
		return ownObjectives.has(objectiveId)
			? undefined
			: { message: `No existe el objetivo «${objectiveId}».`, severity: 'error' };
	}
	const other = catalog.get(territoryId);
	// Decisión de fase 0: un territorio que todavía no está en el repo no bloquea la validación.
	if (!other) {
		return {
			message: `El territorio «${territoryId}» no está en el repo; no se puede verificar «${ref}».`,
			severity: 'warning'
		};
	}
	return other.objectives.some((o) => o.id === objectiveId)
		? undefined
		: { message: `No existe el objetivo «${objectiveId}» en «${territoryId}».`, severity: 'error' };
}
