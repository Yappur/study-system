import type { Exercise, Territory } from '#lib/modules/knowledge/domain/territory.schema';
import { type Issue, issueFactory } from '../issues';

export const MIN_EXERCISES_APPLY = 4;
export const MIN_REVIEW_EXERCISES_APPLY = 2;
export const CHECKLIST_ITEMS = { min: 2, max: 5 } as const;
export const HINTS = { min: 1, max: 3 } as const;

function exercisesByObjective(territory: Territory): Map<string, Exercise[]> {
	const map = new Map<string, Exercise[]>();
	for (const e of territory.exercises)
		map.set(e.objectiveId, [...(map.get(e.objectiveId) ?? []), e]);
	return map;
}

/** Reglas 6, 7 y 8: cantidad de ejercicios por objetivo y checklist de explicación. */
export function objectiveCoverage(territory: Territory): Issue[] {
	const issues: Issue[] = [];
	const byObjective = exercisesByObjective(territory);

	territory.objectives.forEach((o, i) => {
		if (o.deprecated) return;
		const path = `objectives[${i}]`;
		// Las tarjetas se autoevalúan: no cubren el mínimo de ejercicios de un objetivo.
		const exercises = (byObjective.get(o.id) ?? []).filter((e) => e.type !== 'flashcard');
		const inContext = (c: string) =>
			exercises.filter((e) => e.contexts.some((x) => x === c)).length;

		if (o.level === 'apply' || o.level === 'transfer') {
			const issue = issueFactory(territory.id, 6);
			if (exercises.length < MIN_EXERCISES_APPLY) {
				issues.push(
					issue(
						path,
						`«${o.id}» (${o.level}) tiene ${exercises.length} ejercicios; necesita al menos ${MIN_EXERCISES_APPLY}.`
					)
				);
			}
			if (inContext('review') < MIN_REVIEW_EXERCISES_APPLY) {
				issues.push(
					issue(
						path,
						`«${o.id}» tiene ${inContext('review')} ejercicios aptos para review; necesita al menos ${MIN_REVIEW_EXERCISES_APPLY}.`
					)
				);
			}
		}
		if (inContext('pretest') < 1) {
			issues.push(
				issueFactory(territory.id, 7)(
					path,
					`«${o.id}» no tiene ningún ejercicio apto para pretest.`
				)
			);
		}
		const items = o.explainChecklist?.length ?? 0;
		if (o.level === 'understand' && (items < CHECKLIST_ITEMS.min || items > CHECKLIST_ITEMS.max)) {
			issues.push(
				issueFactory(territory.id, 8)(
					`${path}.explainChecklist`,
					`«${o.id}» (understand) tiene ${items} ítems de checklist; deben ser de ${CHECKLIST_ITEMS.min} a ${CHECKLIST_ITEMS.max}.`
				)
			);
		}
	});
	return issues;
}

/** Regla 9: cada distractor de single_choice tiene misconceptionId (y la correcta no). */
export function distractorsHaveMisconceptions(territory: Territory): Issue[] {
	const issue = issueFactory(territory.id, 9);
	return territory.exercises.flatMap((e, i) => {
		if (e.type !== 'single_choice') return [];
		return e.options.flatMap((option, j) => {
			const path = `exercises[${i}].options[${j}]`;
			const isCorrect = option.id === e.correctOptionId;
			if (!isCorrect && !option.misconceptionId)
				return [issue(path, `El distractor «${option.id}» no tiene misconceptionId.`)];
			if (isCorrect && option.misconceptionId)
				return [issue(path, 'La opción correcta no puede tener misconceptionId.')];
			return [];
		});
	});
}

/** Minúsculas, sin tildes y con espacios simples: para comparar textos sin falsos negativos. */
export function normalizeText(text: string): string {
	return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function containsPhrase(text: string, phrase: string): boolean {
	const needle = normalizeText(phrase);
	if (!needle) return false;
	const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'u').test(
		normalizeText(text)
	);
}

/** Regla 15: una tarjeta solo se practica o se repasa y no lleva pistas. */
export function flashcardShape(territory: Territory): Issue[] {
	const issue = issueFactory(territory.id, 15);
	return territory.exercises.flatMap((e, i) => {
		if (e.type !== 'flashcard') return [];
		const issues: Issue[] = [];
		if (e.contexts.some((c) => c !== 'practice' && c !== 'review'))
			issues.push(issue(`exercises[${i}].contexts`, 'Una tarjeta solo admite practice y review.'));
		if (e.hints.length > 0)
			issues.push(issue(`exercises[${i}].hints`, 'Una tarjeta no lleva pistas.'));
		return issues;
	});
}

/**
 * Regla 10 (parte no numérica): de 1 a 3 pistas, y ninguna salvo la última contiene la respuesta.
 * El orden «de general a específica» no se puede verificar con código: queda en la revisión humana.
 * Los numéricos se revisan por variante en rules/numeric.ts; ordering y explain no tienen
 * una respuesta textual que buscar.
 */
export function hintLadder(territory: Territory): Issue[] {
	const issue = issueFactory(territory.id, 10);
	return territory.exercises.flatMap((e, i) => {
		if (e.type === 'flashcard') return [];
		const path = `exercises[${i}].hints`;
		const issues: Issue[] = [];
		if (e.hints.length < HINTS.min || e.hints.length > HINTS.max) {
			issues.push(
				issue(path, `Tiene ${e.hints.length} pistas; deben ser de ${HINTS.min} a ${HINTS.max}.`)
			);
		}
		const answers = answerTexts(e);
		e.hints.slice(0, -1).forEach((hint, j) => {
			const leaked = answers.find((answer) => containsPhrase(hint, answer));
			if (leaked)
				issues.push(
					issue(
						`${path}[${j}]`,
						`La pista revela la respuesta («${leaked}»). Solo la última puede hacerlo.`
					)
				);
		});
		return issues;
	});
}

function answerTexts(e: Exercise): string[] {
	if (e.type === 'single_choice')
		return e.options.filter((o) => o.id === e.correctOptionId).map((o) => o.text);
	if (e.type === 'short_text') return e.acceptedAnswers;
	return [];
}

/** Regla 11: cada concepto tiene las cinco explicaciones completas. */
export function completeExplanations(territory: Territory): Issue[] {
	const issue = issueFactory(territory.id, 11);
	return territory.concepts.flatMap((c, i) =>
		Object.entries(c.explanations).flatMap(([kind, text]) =>
			// «…» es el marcador que usa la skill mientras el concepto está a medio escribir.
			/^[\s.…]*$/.test(text)
				? [
						issue(
							`concepts[${i}].explanations.${kind}`,
							`La explicación «${kind}» de «${c.id}» está vacía.`
						)
					]
				: []
		)
	);
}
