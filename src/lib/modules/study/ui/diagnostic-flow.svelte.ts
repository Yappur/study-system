import type { Answer, CheckResult } from '#lib/modules/practice';
import type { TerritoryId } from '#lib/shared/kernel/ids';
import type {
	ActiveDiagnostic,
	DiagnosticApi,
	DiagnosticQuestion
} from '../application/diagnostic.use-case';

type Confidence = 1 | 2 | 3;

export type DiagnosticView =
	| { name: 'loading' }
	| { name: 'error' }
	| {
			name: 'question';
			question: DiagnosticQuestion;
			number: number;
			shownAt: number;
			result: { check: CheckResult; answer: Answer; mirage: boolean } | null;
			saving: boolean;
	  }
	| { name: 'done'; answered: number };

/**
 * El flujo del diagnóstico en la UI: pide la próxima pregunta, entrega la respuesta y avisa al
 * terminar. No decide nada: el orden de las preguntas lo arma el dominio de study.
 */
export class DiagnosticFlow {
	view = $state.raw<DiagnosticView>({ name: 'loading' });

	readonly #api: DiagnosticApi;
	readonly #now: () => number;
	#active: ActiveDiagnostic | null = null;

	constructor(api: DiagnosticApi, now: () => number = () => performance.now()) {
		this.#api = api;
		this.#now = now;
	}

	async start(territoryId: TerritoryId) {
		this.view = { name: 'loading' };
		const started = await this.#api.startDiagnostic(territoryId);
		if (!started.ok) {
			this.view = { name: 'error' };
			return;
		}
		this.#active = started.value;
		await this.next();
	}

	answer(input: { answer: Answer; confidence: Confidence }) {
		const view = this.view;
		if (view.name !== 'question' || view.result || !this.#active) return;
		const submitted = this.#api.submitAnswer(this.#active, view.question, {
			...input,
			durationMs: Math.round(this.#now() - view.shownAt)
		});
		this.#active = submitted.active;
		const result = { check: submitted.check, answer: input.answer, mirage: submitted.mirage };
		this.view = { ...view, result, saving: true };
		void submitted.saved.then(() => {
			if (this.view.name === 'question') this.view = { ...this.view, saving: false };
		});
	}

	async next() {
		if (!this.#active || (this.view.name === 'question' && this.view.saving)) return;
		this.view = { name: 'loading' };
		const next = await this.#api.nextQuestion(this.#active);
		if (!next.ok) {
			this.view = { name: 'error' };
			return;
		}
		this.#active = next.value.active;
		const answered = this.#active.state.answers.length;
		this.view = next.value.question
			? {
					name: 'question',
					question: next.value.question,
					number: answered + 1,
					shownAt: this.#now(),
					result: null,
					saving: false
				}
			: { name: 'done', answered };
	}
}
