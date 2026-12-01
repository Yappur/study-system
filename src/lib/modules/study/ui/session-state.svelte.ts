import type { Answer, CheckResult } from '#lib/modules/practice';
import type { makeFinishSession, SessionSummary } from '../application/finish-session.use-case';
import type { makePlanSession, PlannedSession } from '../application/plan-session.use-case';
import type { makePrepareStep, PreparedStep } from '../application/prepare-step.use-case';
import type { ActiveSession, makeStartSession } from '../application/start-session.use-case';
import type { makeSubmitStep, StepInput } from '../application/submit-step.use-case';
import { isFinished, questionProgress } from '../domain/session';
import { DEFAULT_SESSION_MINUTES, type SessionPhase } from '../domain/session-plan';

/** Los casos de uso de study, ya armados por la raíz de composición. */
export interface StudyApi {
	planSession: ReturnType<typeof makePlanSession>;
	startSession: ReturnType<typeof makeStartSession>;
	prepareStep: ReturnType<typeof makePrepareStep>;
	submitStep: ReturnType<typeof makeSubmitStep>;
	finishSession: ReturnType<typeof makeFinishSession>;
}

export type ShownStep = Exclude<PreparedStep, { kind: 'skip' }>;

export type SessionView =
	| { name: 'loading' }
	| { name: 'empty'; planned: PlannedSession | null }
	| { name: 'error'; error: string }
	| {
			name: 'step';
			prepared: ShownStep;
			/** Momento en que se mostró, para `durationMs`. */
			shownAt: number;
			result: { check?: CheckResult; answer?: Answer; mirage: boolean } | null;
			saving: boolean;
	  }
	| { name: 'summary'; summary: SessionSummary };

type Confidence = 1 | 2 | 3;

/** Orden fijo de las etapas en el indicador de la sesión (ux.md → «3. Pregunta»). */
const STAGES: readonly SessionPhase[] = ['claim', 'probe', 'learn', 'challenge'];

/**
 * El flujo de una sesión en la UI: arma la sesión, recorre los pasos y muestra el resumen.
 * No decide nada pedagógico: solo llama a los casos de uso en orden. `$state.raw` porque los
 * valores se reemplazan enteros (son inmutables) y no hace falta reactividad profunda.
 */
export class StudyFlow {
	view = $state.raw<SessionView>({ name: 'loading' });
	planned = $state.raw<PlannedSession | null>(null);
	active = $state.raw<ActiveSession | null>(null);

	readonly #api: StudyApi;
	readonly #now: () => number;

	constructor(api: StudyApi, now: () => number = () => performance.now()) {
		this.#api = api;
		this.#now = now;
	}

	/** «Pregunta N de T»: solo preguntas, y el total se ajusta si un paso se saltea. */
	get progress(): { current: number; total: number } {
		const state = this.active?.state;
		if (!state) return { current: 0, total: 0 };
		const { done, total } = questionProgress(state);
		// Con el resultado a la vista, la pregunta ya cuenta como hecha pero sigue siendo la actual.
		const pending =
			this.view.name === 'step' &&
			this.view.prepared.kind === 'exercise' &&
			this.view.result === null;
		return { current: Math.min(done + (pending ? 1 : 0), total), total };
	}

	/** Las etapas que tiene la sesión de hoy, en orden; las que no tiene no se muestran. */
	get stages(): SessionPhase[] {
		const phases = new Set(this.active?.state.plan.steps.map((s) => s.phase));
		return STAGES.filter((phase) => phases.has(phase));
	}

	async start(minutes: number = DEFAULT_SESSION_MINUTES) {
		this.view = { name: 'loading' };
		const planned = await this.#api.planSession({ minutes });
		if (!planned.ok) {
			this.view =
				planned.error === 'no-territory'
					? { name: 'empty', planned: null }
					: { name: 'error', error: planned.error };
			return;
		}
		this.planned = planned.value;
		if (planned.value.plan.steps.length === 0) {
			this.view = { name: 'empty', planned: planned.value };
			return;
		}
		this.active = await this.#api.startSession(planned.value.plan);
		await this.#advance();
	}

	answer(input: { answer: Answer; confidence: Confidence; hintsUsed: number }) {
		if (this.view.name !== 'step') return;
		const durationMs = Math.round(this.#now() - this.view.shownAt);
		this.#submit({ kind: 'answer', ...input, durationMs }, input.answer);
	}

	selfCheck(checkedItems: number) {
		this.#submit({ kind: 'self-check', checkedItems });
	}

	async read() {
		const saved = this.#submit({ kind: 'read' });
		await saved;
		await this.#advance();
	}

	async next() {
		if (this.view.name === 'step' && this.view.saving) return;
		await this.#advance();
	}

	/** Terminar antes: lo hecho ya está en el diario; se cierra la sesión con lo completado. */
	async quit() {
		if (!this.active) return;
		this.view = { name: 'loading' };
		this.view = { name: 'summary', summary: await this.#api.finishSession(this.active) };
	}

	#submit(input: StepInput, answer?: Answer): Promise<void> {
		const view = this.view;
		if (view.name !== 'step' || view.result || !this.active) return Promise.resolve();
		const submitted = this.#api.submitStep(this.active.state, view.prepared, input);
		this.active = { ...this.active, state: submitted.session };
		const result = {
			mirage: submitted.mirage,
			...(submitted.check ? { check: submitted.check } : {}),
			...(answer ? { answer } : {})
		};
		this.view = { ...view, result, saving: true };
		return submitted.saved.then(() => {
			if (this.view.name === 'step') this.view = { ...this.view, saving: false };
		});
	}

	async #advance() {
		if (!this.active) return;
		this.view = { name: 'loading' };
		while (!isFinished(this.active.state)) {
			const prepared = await this.#api.prepareStep(this.active.state);
			if (!prepared.ok) {
				this.view = { name: 'error', error: prepared.error };
				return;
			}
			if (prepared.value.kind !== 'skip') {
				this.view = {
					name: 'step',
					prepared: prepared.value,
					shownAt: this.#now(),
					result: null,
					saving: false
				};
				return;
			}
			const skipped = this.#api.submitStep(this.active.state, prepared.value, { kind: 'skip' });
			this.active = { ...this.active, state: skipped.session };
		}
		this.view = { name: 'summary', summary: await this.#api.finishSession(this.active) };
	}
}
