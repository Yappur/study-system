<script lang="ts">
	import { X } from '@lucide/svelte';
	import { onMount, type Snippet, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { type CheckResult, ExerciseView, FeedbackPanel } from '#lib/modules/practice';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';
	import type { SessionSummary as Summary } from '../application/finish-session.use-case';
	import ExplanationStep from './ExplanationStep.svelte';
	import SessionSummary from './SessionSummary.svelte';
	import { type ShownStep, type StudyApi, StudyFlow } from './session-state.svelte';

	interface Props {
		api: StudyApi;
		/** Adónde vuelve al terminar o al salir: el mapa. */
		exitHref: string;
		onExit: () => void;
		/**
		 * Lo que acompaña a una explicación o a una respuesta, por ejemplo «Preguntar a tu IA». Lo
		 * provee la ruta: study no conoce a assist (modules.md).
		 */
		stepAside?: Snippet<[ShownStep, CheckResult | undefined]>;
		/** Arriba del resumen final: el mapa con lo ganado y la racha, que son de motivation. */
		summaryTop?: Snippet<[Summary]>;
	}

	let { api, exitHref, onExit, stepAside, summaryTop }: Props = $props();

	const companion = getCompanion();

	// La sesión vive mientras viva el componente: se arma una vez con la API recibida y arranca
	// sola, sin nada para configurar (ux.md, principio 3).
	const flow = new StudyFlow(untrack(() => api));
	onMount(() => {
		flow.start();
	});

	const view = $derived(flow.view);
	const planned = $derived(flow.planned);
	const progress = $derived(flow.progress);
	const stages = $derived(flow.stages);
	// Ítems marcados en la última autoevaluación, para decir cuántos faltaron.
	const lastChecked = $derived.by(() => {
		const last = flow.active?.state.outcomes.at(-1);
		return last?.kind === 'self-checked' ? last.checkedItems : 0;
	});

	let confirmingQuit = $state(false);

	async function quit() {
		confirmingQuit = false;
		await flow.quit();
		onExit();
	}
</script>

<div class="mx-auto flex w-full max-w-[560px] flex-col gap-5">
	{#if view.name === 'loading'}
		<p class="py-10 text-center text-muted" aria-live="polite">{es.session.planning}</p>
	{:else if view.name === 'empty'}
		<Card>
			<p>{view.planned ? es.session.emptyPlan : es.app.noTerritory}</p>
		</Card>
		<a class="text-center font-semibold text-primary" href={exitHref}>{es.summary.map}</a>
	{:else if view.name === 'error'}
		<Card tone="mirage"><p>{es.app.contentUnavailable}</p></Card>
	{:else if view.name === 'step'}
		{@const step = view.prepared.step}
		{@const current = stages.indexOf(step.phase)}
		<header class="flex flex-col gap-3">
			<div class="grid grid-cols-[44px_1fr_44px] items-center">
				<button
					type="button"
					class="grid size-11 place-items-center rounded-full border border-line bg-surface"
					aria-label={es.session.quit}
					onclick={() => (confirmingQuit = true)}
				>
					<X size={20} />
				</button>
				{#if view.prepared.kind === 'exercise'}
					<p class="text-center text-sm font-semibold text-muted">
						Pregunta {progress.current} de {progress.total}
					</p>
				{/if}
			</div>
			<ol class="grid gap-1.5" style:grid-template-columns="repeat({stages.length}, 1fr)">
				{#each stages as stage, i (stage)}
					<li
						class="flex flex-col gap-1 text-xs font-semibold {i === current
							? 'text-text'
							: 'text-muted'}"
						aria-current={i === current ? 'step' : undefined}
						data-phase={stage}
					>
						<span class="h-1.5 rounded-chip {i <= current ? 'bg-primary' : 'bg-surface-2'}"></span>
						{es.session.stage[stage]}
					</li>
				{/each}
			</ol>
		</header>

		{#if confirmingQuit}
			<div
				class="fixed inset-0 z-20 grid place-items-center bg-bg/80 p-4"
				role="alertdialog"
				aria-modal="true"
				aria-labelledby="quit-title"
			>
				<div class="flex w-full max-w-sm flex-col gap-4 rounded-card border border-line bg-surface p-5">
					<p id="quit-title" class="font-display text-lg font-bold">{es.session.quitConfirm}</p>
					<Button onclick={() => (confirmingQuit = false)}>{es.session.quitNo}</Button>
					<Button variant="secondary" onclick={quit}>{es.session.quitYes}</Button>
				</div>
			</div>
		{/if}

		{#key view.shownAt}
			<div class="flex flex-col gap-5" in:fade={{ duration: 200 }}>
				{#if view.prepared.kind === 'explanation'}
					{@const explanation = view.prepared}
					<ExplanationStep details={explanation.details} busy={view.saving} onDone={() => flow.read()} />
					{@render stepAside?.(explanation, undefined)}
				{:else}
					{@const prepared = view.prepared}
					{@const recovering = step.phase === 'claim' || step.phase === 'challenge'}
					{@const explain = prepared.item.exercise.type === 'explain'}
					{#if !view.result || explain}
						<p
							class="self-start rounded-chip px-3 py-1 text-xs font-bold {recovering
								? 'bg-primary/15 text-primary'
								: 'bg-progress-fill text-progress'}"
						>
							{recovering ? es.session.recovering : es.session.newZone} · {prepared.details.concept.title}
						</p>
						<ExerciseView
							item={prepared.item}
							locked={view.result !== null}
							onAnswer={(input) => flow.answer(input)}
							onSelfCheck={(checked) => flow.selfCheck(checked)}
						>
							{#snippet notice()}
								{#if step.phase === 'probe'}
									<div class="flex items-center gap-3 rounded-field bg-surface-2 p-3">
										<Companion size={44} class="shrink-0" />
										<p class="text-sm text-text-soft">{companion.current.lines.probe}</p>
									</div>
								{:else if planned?.reinforcement && planned.target && step.phase === 'learn'}
									<div class="flex items-center gap-3 rounded-field bg-surface-2 p-3">
										<Companion size={44} class="shrink-0" />
										<p class="text-sm text-text-soft">
											{companion.current.lines.reinforce}
											{planned.target.statement}
										</p>
									</div>
								{/if}
							{/snippet}
						</ExerciseView>
					{/if}

					{#if view.result}
						{#if explain}
							{@const total = prepared.item.checklist?.length ?? 0}
							{@const checked = view.result.check?.correct ?? false}
							<Card tone={checked ? 'progress' : 'primary'}>
								<p>
									{#if checked}
										{es.selfExplanation.approved}
									{:else}
										Puntos que te faltaron: {total - lastChecked}. La próxima vez incluilos.
									{/if}
								</p>
							</Card>
						{:else if view.result.check}
							<FeedbackPanel
								item={prepared.item}
								check={view.result.check}
								given={view.result.answer}
								mirage={view.result.mirage}
							/>
						{/if}
						<div class="flex flex-col gap-2">
							{@render stepAside?.(prepared, view.result.check)}
							<Button onclick={() => flow.next()} disabled={view.saving}>
								{es.session.understood}
							</Button>
						</div>
					{/if}
				{/if}
			</div>
		{/key}
	{:else if view.name === 'summary'}
		<SessionSummary summary={view.summary} {exitHref}>
			{#snippet top()}
				{@render summaryTop?.(view.summary)}
			{/snippet}
		</SessionSummary>
	{/if}
</div>
