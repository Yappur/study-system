import type { Answer, CheckResult } from '#lib/modules/practice';
import type { makeFinishSession, SessionSummary } from '../application/finish-session.use-case';
import type { makePlanSession, PlannedSession } from '../application/plan-session.use-case';
import type { makePrepareStep, PreparedStep } from '../application/prepare-step.use-case';
import type { ActiveSession, makeStartSession } from '../application/start-session.use-case';
import type { makeSubmitStep, StepInput } from '../application/submit-step.use-case';
import { isFinished } from '../domain/session';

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
	| { name: 'choose' }
	| { name: 'loading' }
	| { name: 'empty'; planned: PlannedSession | null }
	| { name: 'error'; error: string }
	| {
			name: 'step';
			prepared: ShownStep;
			/** Momento en que se mostró, para `durationMs`. */
			shownAt: number;
			result: { check?: CheckResult; mirage: boolean } | null;
			saving: boolean;
	  }
	| { name: 'summary'; summary: SessionSummary };

type Confidence = 1 | 2 | 3;

/**
 * El flujo de una sesión en la UI: elige duración, recorre los pasos y muestra el resumen.
 * No decide nada pedagógico: solo llama a los casos de uso en orden. `$state.raw` porque los
 * valores se reemplazan enteros (son inmutables) y no hace falta reactividad profunda.
 */
export class StudyFlow {
	view = $state.raw<SessionView>({ name: 'choose' });
	planned = $state.raw<PlannedSession | null>(null);
	active = $state.raw<ActiveSession | null>(null);

	readonly #api: StudyApi;
	readonly #now: () => number;

	constructor(api: StudyApi, now: () => number = () => performance.now()) {
		this.#api = api;
		this.#now = now;
	}

	get progress(): { current: number; total: number } {
		const state = this.active?.state;
		if (!state) return { current: 0, total: 0 };
		// Con el resultado a la vista, el paso ya cuenta como hecho pero sigue siendo el actual.
		const answered = this.view.name === 'step' && this.view.result !== null;
		return {
			current: state.outcomes.length + (answered ? 0 : 1),
			total: state.plan.steps.length
		};
	}

	async start(minutes: number) {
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
		this.#submit({ kind: 'answer', ...input, durationMs });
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

	reset() {
		this.view = { name: 'choose' };
		this.planned = null;
		this.active = null;
	}

	#submit(input: StepInput): Promise<void> {
		const view = this.view;
		if (view.name !== 'step' || view.result || !this.active) return Promise.resolve();
		const submitted = this.#api.submitStep(this.active.state, view.prepared, input);
		this.active = { ...this.active, state: submitted.session };
		const result = submitted.check
			? { check: submitted.check, mirage: submitted.mirage }
			: { mirage: submitted.mirage };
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
