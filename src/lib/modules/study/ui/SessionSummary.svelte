<script lang="ts">
	import { CalendarClock } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import type { SessionSummary } from '../application/finish-session.use-case';
	import { calibrationVerdict } from '../domain/session-summary';

	// Fin de la expedición (ux.md → «5. Fin de la expedición»).
	interface Props {
		summary: SessionSummary;
		exitHref: string;
		/** El mapa chico y los datos de motivation, que llegan desde la ruta. */
		top?: Snippet;
	}

	let { summary, exitHref, top }: Props = $props();

	const verdict = $derived(calibrationVerdict(summary.calibration));
	const verdictText = $derived(
		{
			pending: es.summary.calibrationPending,
			calibrated: es.summary.calibrationGood,
			overconfident: es.summary.calibrationOver,
			underconfident: es.summary.calibrationUnder
		}[verdict]
	);
	const score = $derived(summary.calibration.status === 'ok' ? summary.calibration.score : null);
	const answered = $derived(summary.calibration.answers);
	const needed = $derived(
		summary.calibration.status === 'insufficient-data'
			? answered + summary.calibration.missing
			: answered
	);
</script>

<section class="flex flex-col gap-5" aria-labelledby="summary-title">
	<div class="flex items-center gap-3">
		<Companion size={64} class="shrink-0" />
		<h1 id="summary-title" class="font-display text-3xl leading-tight font-extrabold">
			{es.summary.title}
		</h1>
	</div>

	{@render top?.()}

	<div class="grid grid-cols-2 gap-2">
		<p class="flex flex-col rounded-field bg-surface p-4">
			<span class="font-display text-2xl font-extrabold">{summary.answers.recovered}</span>
			<span class="text-xs text-muted">{es.summary.recovered}</span>
		</p>
		<p class="flex flex-col rounded-field bg-surface p-4">
			<span class="font-display text-2xl font-extrabold">
				{summary.answers.correct} de {summary.answers.answered}
			</span>
			<span class="text-xs text-muted">{es.summary.correct}</span>
		</p>
	</div>

	<div class="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
		<p class="flex items-baseline justify-between gap-2">
			<span class="font-display font-bold">{verdictText}</span>
		</p>
		<div class="h-2 overflow-hidden rounded-chip bg-surface-2">
			<div
				class="h-full rounded-chip bg-progress"
				style:width="{score !== null ? score * 100 : (answered / Math.max(needed, 1)) * 100}%"
			></div>
		</div>
		<p class="text-xs text-muted">
			{#if score === null}
				Llevás {answered} de {needed} respuestas.
			{:else}
				Cuando dijiste «{es.confidence.labels[3]}», acertaste {summary.calibration.buckets[2]?.correct ?? 0}
				de {summary.calibration.buckets[2]?.answers ?? 0}.
			{/if}
		</p>
	</div>

	<p class="flex items-center gap-2 text-sm text-text-soft">
		<CalendarClock size={18} class="text-muted" aria-hidden="true" />
		{es.summary.next}:
		{#if summary.nextReviewInDays === null}
			cuando quieras.
		{:else if summary.nextReviewInDays === 0}
			hoy.
		{:else if summary.nextReviewInDays === 1}
			mañana.
		{:else}
			en {summary.nextReviewInDays} días.
		{/if}
	</p>

	<Button href={exitHref}>{es.summary.map}</Button>
</section>
