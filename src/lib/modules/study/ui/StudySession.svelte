<script lang="ts">
	import { type Snippet, untrack } from 'svelte';
	import { type CheckResult, ExerciseView, FeedbackPanel } from '#lib/modules/practice';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';
	import DurationPicker from './DurationPicker.svelte';
	import ExplanationStep from './ExplanationStep.svelte';
	import SessionSummary from './SessionSummary.svelte';
	import { type ShownStep, type StudyApi, StudyFlow } from './session-state.svelte';

	interface Props {
		api: StudyApi;
		mapHref: (territoryId: string) => string;
		/**
		 * Lo que acompaña a una explicación o a un ejercicio, por ejemplo «Seguir con tu IA». Lo
		 * provee la ruta: study no conoce a assist (modules.md).
		 */
		stepAside?: Snippet<[ShownStep, CheckResult | undefined]>;
	}

	let { api, mapHref, stepAside }: Props = $props();

	// La sesión vive mientras viva el componente: se arma una vez con la API recibida.
	const flow = new StudyFlow(untrack(() => api));

	const view = $derived(flow.view);
	const planned = $derived(flow.planned);
	const progress = $derived(flow.progress);
	// Ítems marcados en la última autoevaluación, para decir cuántos faltaron.
	const lastChecked = $derived.by(() => {
		const last = flow.active?.state.outcomes.at(-1);
		return last?.kind === 'self-checked' ? last.checkedItems : 0;
	});
</script>

<div class="flex flex-col gap-6">
	{#if view.name === 'choose'}
		<DurationPicker onStart={(minutes) => flow.start(minutes)} />
	{:else if view.name === 'loading'}
		<p class="text-muted" aria-live="polite">{es.session.planning}</p>
	{:else if view.name === 'empty'}
		<Card>
			<p>{view.planned ? es.session.emptyPlan : es.app.noTerritory}</p>
		</Card>
	{:else if view.name === 'error'}
		<Card tone="danger"><p>{es.app.contentUnavailable}</p></Card>
	{:else if view.name === 'step'}
		{@const step = view.prepared.step}
		<header class="flex flex-col gap-1">
			<div class="flex items-center justify-between text-sm text-muted">
				<span>Paso {progress.current} de {progress.total}</span>
				<Button variant="ghost" onclick={() => flow.quit()}>{es.session.quit}</Button>
			</div>
			<progress class="h-2 w-full accent-accent" max={progress.total} value={progress.current - 1}
			></progress>
			<p class="font-semibold text-accent" data-phase={step.phase}>{es.session.phase[step.phase]}</p>
			{#if step.phase === 'probe'}
				<p class="text-sm text-muted">{es.session.probeNote}</p>
			{/if}
			{#if planned?.reinforcement && planned.target && step.phase === 'learn'}
				<p class="text-sm text-warn">Venís fallando un objetivo seguido. Antes, reforzamos su base: {planned.target.statement}</p>
			{/if}
		</header>

		{#key view.shownAt}
			{#if view.prepared.kind === 'explanation'}
				{@const explanation = view.prepared}
				<ExplanationStep details={explanation.details} busy={view.saving} onDone={() => flow.read()} />
				{@render stepAside?.(explanation, undefined)}
			{:else}
				{@const prepared = view.prepared}
				<ExerciseView
					item={prepared.item}
					locked={view.result !== null}
					onAnswer={(input) => flow.answer(input)}
					onSelfCheck={(checked) => flow.selfCheck(checked)}
				>
					{#snippet aside()}
						{@render stepAside?.(prepared, view.name === 'step' ? view.result?.check : undefined)}
					{/snippet}
				</ExerciseView>

				{#if view.result}
					{#if prepared.item.exercise.type === 'explain'}
						{@const total = prepared.item.checklist?.length ?? 0}
						{@const checked = view.result.check?.correct ?? false}
						<Card tone={checked ? 'success' : 'warn'}>
							<p>
								{#if checked}
									{es.selfExplanation.approved}
								{:else}
									Puntos que te faltaron: {total - lastChecked}. La próxima vez incluilos.
								{/if}
							</p>
						</Card>
					{:else if view.result.check}
						<FeedbackPanel item={prepared.item} check={view.result.check} mirage={view.result.mirage} />
					{/if}
					<Button onclick={() => flow.next()} disabled={view.saving}>
						{progress.current >= progress.total ? es.session.finish : es.session.next}
					</Button>
				{/if}
			{/if}
		{/key}
	{:else if view.name === 'summary'}
		<SessionSummary
			summary={view.summary}
			mapHref={planned ? mapHref(planned.territoryId) : null}
			onAgain={() => flow.reset()}
		/>
	{/if}
</div>
