import type { ContentError, ObjectiveDetails } from '#lib/modules/knowledge';
import {
	type Answer,
	type CheckResult,
	checkAnswer,
	type ExerciseType,
	type PracticeItem
} from '#lib/modules/practice';
import { type Confidence, isDiagnosticPass, type SessionId } from '#lib/modules/progress';
import type { IdGenerator } from '#lib/shared/kernel/id-generator';
import type { ExerciseId, ObjectiveId, TerritoryId } from '#lib/shared/kernel/ids';
import { err, ok, type Result } from '#lib/shared/kernel/result';
import {
	assumedPrerequisites,
	type DiagnosticState,
	nextObjective,
	startDiagnosticState,
	withAnswer,
	withSkip
} from '../domain/diagnostic';
import type { GetObjective, PickExercise, RecordEvent } from './study-deps';

// Diagnóstico inicial: un test adaptativo corto al empezar un territorio (pedagogy.md →
// «Diagnóstico inicial»). El algoritmo es del dominio; acá se buscan los ejercicios y se registra.

export type GetRequiredGraph = (
	territoryId: TerritoryId
) => Promise<Result<DiagnosticState['graph'], ContentError>>;

export interface DiagnosticDeps {
	getRequiredGraph: GetRequiredGraph;
	getObjective: GetObjective;
	pickExercise: PickExercise;
	record: RecordEvent;
	ids: IdGenerator;
}

export interface ActiveDiagnostic {
	/** Agrupa las respuestas en el diario; el diagnóstico no es una sesión de estudio. */
	sessionId: SessionId;
	state: DiagnosticState;
	seen: readonly ExerciseId[];
}

export interface DiagnosticQuestion {
	objectiveId: ObjectiveId;
	details: ObjectiveDetails;
	item: PracticeItem;
}

export interface DiagnosticInput {
	answer: Answer;
	confidence: Confidence;
	durationMs: number;
}

export interface SubmittedDiagnosticAnswer {
	active: ActiveDiagnostic;
	check: CheckResult;
	mirage: boolean;
	/** Se resuelve cuando los eventos quedaron en el diario. */
	saved: Promise<void>;
}

/** Mide lo que ya sabe: se pregunta con ejercicios de repaso o de práctica, no de sondeo. */
const CONTEXTS = ['review', 'practice'] as const;
const ANSWERABLE: readonly ExerciseType[] = ['single_choice', 'numeric', 'short_text', 'ordering'];

export function makeDiagnostic(deps: DiagnosticDeps) {
	async function startDiagnostic(
		territoryId: TerritoryId
	): Promise<Result<ActiveDiagnostic, ContentError>> {
		const graph = await deps.getRequiredGraph(territoryId);
		if (!graph.ok) return graph;
		return ok({
			sessionId: deps.ids.next() as string as SessionId,
			state: startDiagnosticState(graph.value),
			seen: []
		});
	}

	/**
	 * La próxima pregunta, o null si el diagnóstico terminó. Un objetivo sin ejercicio apto se
	 * saltea y se elige otro; el diagnóstico devuelto ya lo refleja.
	 */
	async function nextQuestion(
		active: ActiveDiagnostic
	): Promise<
		Result<{ active: ActiveDiagnostic; question: DiagnosticQuestion | null }, ContentError>
	> {
		let state = active.state;
		for (let objectiveId = nextObjective(state); objectiveId; objectiveId = nextObjective(state)) {
			const question = await questionFor(objectiveId, active.seen);
			if (!question.ok) return question;
			if (question.value) return ok({ active: { ...active, state }, question: question.value });
			state = withSkip(state, objectiveId);
		}
		return ok({ active: { ...active, state }, question: null });
	}

	async function questionFor(
		objectiveId: ObjectiveId,
		seen: readonly ExerciseId[]
	): Promise<Result<DiagnosticQuestion | null, ContentError>> {
		const details = await deps.getObjective(objectiveId);
		if (!details.ok) return details.error === 'not-found' ? ok(null) : details;
		for (const context of CONTEXTS) {
			const picked = await deps.pickExercise(objectiveId, {
				context,
				exclude: [...seen],
				types: ANSWERABLE
			});
			if (picked.ok && !seen.includes(picked.value.exercise.id)) {
				return ok({ objectiveId, details: details.value, item: picked.value });
			}
			if (!picked.ok && picked.error === 'unavailable') return err('unavailable');
		}
		return ok(null);
	}

	/**
	 * Corrige y registra la respuesta (contexto `diagnostic`, sin pistas). Si cuenta como acierto,
	 * registra como `introduced` los prerrequisitos que ese acierto supone y nadie preguntó.
	 */
	function submitAnswer(
		active: ActiveDiagnostic,
		question: DiagnosticQuestion,
		input: DiagnosticInput
	): SubmittedDiagnosticAnswer {
		const { item, objectiveId } = question;
		const check = checkAnswer(item, input.answer);
		const answer = {
			exerciseId: item.exercise.id,
			...(item.variant ? { variantId: item.variant.variantId } : {}),
			objectiveId,
			sessionId: active.sessionId,
			context: 'diagnostic' as const,
			correct: check.correct,
			confidence: input.confidence,
			hintsUsed: 0,
			...(check.misconceptionId ? { misconceptionId: check.misconceptionId } : {}),
			durationMs: input.durationMs
		};
		const passed = isDiagnosticPass(answer);
		const state = withAnswer(active.state, objectiveId, passed);

		const before = new Set(assumedPrerequisites(state.graph, active.state.answers));
		const assumed = assumedPrerequisites(state.graph, state.answers).filter(
			(id) => !before.has(id)
		);
		const saved = (async () => {
			await deps.record({ type: 'ExerciseAnswered', payload: answer });
			for (const id of assumed) {
				await deps.record({
					type: 'ObjectiveIntroduced',
					payload: { objectiveId: id, via: 'diagnostic' }
				});
			}
		})();

		return {
			active: { ...active, state, seen: [...active.seen, item.exercise.id] },
			check,
			mirage: !check.correct && input.confidence === 3,
			saved
		};
	}

	return { startDiagnostic, nextQuestion, submitAnswer };
}

export type DiagnosticApi = ReturnType<typeof makeDiagnostic>;
