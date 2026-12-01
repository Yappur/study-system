<script lang="ts">
	import { X } from '@lucide/svelte';
	import { onMount, type Snippet, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { ExerciseView, FeedbackPanel } from '#lib/modules/practice';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import type { TerritoryId } from '#lib/shared/kernel/ids';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';
	import type { DiagnosticApi } from '../application/diagnostic.use-case';
	import { DiagnosticFlow } from './diagnostic-flow.svelte';

	// Diagnóstico inicial (ux.md → «7. Diagnóstico»): preguntas sin pistas con el compañero
	// explicando qué pasa y, al final, el mapa con las zonas despejadas.
	interface Props {
		api: DiagnosticApi;
		territoryId: TerritoryId;
		/** Adónde vuelve al terminar o al salir: el mapa. */
		exitHref: string;
		onExit: () => void;
		/** Arriba del cierre: el mapa con las zonas despejadas, que es de motivation. */
		doneTop?: Snippet;
	}

	let { api, territoryId, exitHref, onExit, doneTop }: Props = $props();

	const companion = getCompanion();
	const flow = new DiagnosticFlow(untrack(() => api));
	onMount(() => {
		flow.start(territoryId);
	});

	const view = $derived(flow.view);
	let confirmingQuit = $state(false);
</script>

<div class="mx-auto flex w-full max-w-[560px] flex-col gap-5">
	{#if view.name === 'loading'}
		<p class="py-10 text-center text-muted" aria-live="polite">{es.diagnostic.loading}</p>
	{:else if view.name === 'error'}
		<Card tone="mirage"><p>{es.app.contentUnavailable}</p></Card>
		<a class="text-center font-semibold text-primary" href={exitHref}>{es.summary.map}</a>
	{:else if view.name === 'question'}
		<header class="grid grid-cols-[44px_1fr_44px] items-center">
			<button
				type="button"
				class="grid size-11 place-items-center rounded-full border border-line bg-surface"
				aria-label={es.session.quit}
				onclick={() => (confirmingQuit = true)}
			>
				<X size={20} />
			</button>
			<p class="text-center text-sm font-semibold text-muted">
				{es.diagnostic.title} · {es.diagnostic.question}
				{view.number}
			</p>
		</header>

		{#if confirmingQuit}
			<div
				class="fixed inset-0 z-20 grid place-items-center bg-bg/80 p-4"
				role="alertdialog"
				aria-modal="true"
				aria-labelledby="quit-title"
			>
				<div class="flex w-full max-w-sm flex-col gap-4 rounded-card border border-line bg-surface p-5">
					<p id="quit-title" class="font-display text-lg font-bold">{es.diagnostic.quitConfirm}</p>
					<Button onclick={() => (confirmingQuit = false)}>{es.diagnostic.quitNo}</Button>
					<Button variant="secondary" onclick={onExit}>{es.session.quitYes}</Button>
				</div>
			</div>
		{/if}

		{#key view.shownAt}
			<div class="flex flex-col gap-5" in:fade={{ duration: 200 }}>
				{#if !view.result}
					<p class="self-start rounded-chip bg-progress-fill px-3 py-1 text-xs font-bold text-progress">
						{view.question.details.concept.title}
					</p>
					<ExerciseView
						item={view.question.item}
						locked={false}
						hintsAllowed={false}
						onAnswer={(input) => flow.answer(input)}
						onSelfCheck={() => {}}
					>
						{#snippet notice()}
							{#if view.number === 1}
								<div class="flex items-center gap-3 rounded-field bg-surface-2 p-3">
									<Companion size={44} class="shrink-0" />
									<p class="text-sm text-text-soft">{companion.current.lines.diagnostic}</p>
								</div>
							{/if}
						{/snippet}
					</ExerciseView>
				{:else}
					<FeedbackPanel
						item={view.question.item}
						check={view.result.check}
						given={view.result.answer}
						mirage={view.result.mirage}
					/>
					<Button onclick={() => flow.next()} disabled={view.saving}>
						{es.session.understood}
					</Button>
				{/if}
			</div>
		{/key}
	{:else if view.name === 'done'}
		<div class="flex flex-col gap-5" in:fade={{ duration: 200 }}>
			<h1 class="text-center font-display text-3xl font-extrabold">{es.diagnostic.done}</h1>
			{@render doneTop?.()}
			<div class="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
				<Companion size={52} class="shrink-0" />
				<p class="text-sm">
					<span class="block text-xs font-bold text-primary">{companion.current.name}</span>
					{companion.current.lines.diagnosticDone}
				</p>
			</div>
			<Button href={exitHref}>{es.summary.map}</Button>
		</div>
	{/if}
</div>
