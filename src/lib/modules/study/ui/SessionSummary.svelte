<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';
	import type { SessionSummary } from '../application/finish-session.use-case';

	interface Props {
		summary: SessionSummary;
		mapHref: string | null;
		onAgain: () => void;
	}

	let { summary, mapHref, onAgain }: Props = $props();

	const bets = $derived(summary.answers.byConfidence.filter((b) => b.answers > 0));
</script>

<section class="flex flex-col gap-4" aria-labelledby="summary-title">
	<h2 id="summary-title" class="text-2xl font-bold">{es.summary.title}</h2>

	{#if summary.answers.answered > 0}
		<Card>
			<p class="text-lg font-medium">
				Respuestas correctas: {summary.answers.correct} de {summary.answers.answered}
			</p>
			{#if summary.answers.mirages > 0}
				<p class="text-warn">Espejismos detectados: {summary.answers.mirages}</p>
			{/if}
		</Card>
	{/if}

	<Card>
		<h3 class="mb-2 font-semibold">{es.summary.changes}</h3>
		{#if summary.changes.length === 0}
			<p class="text-muted">{es.summary.noChanges}</p>
		{:else}
			<ul class="flex flex-col gap-1">
				{#each summary.changes as change (change.objectiveId)}
					<li>
						{change.statement}
						<span class="text-muted">
							{es.mastery[change.before]} → <strong class="text-success">{es.mastery[change.after]}</strong>
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</Card>

	{#if bets.length > 0}
		<Card>
			<h3 class="mb-2 font-semibold">{es.summary.calibration}</h3>
			<ul class="flex flex-col gap-1">
				{#each bets as bet (bet.confidence)}
					<li>
						{es.confidence.labels[bet.confidence]}: {bet.correct} de {bet.answers} correctas
					</li>
				{/each}
			</ul>
			<p class="mt-2 text-sm text-muted">
				{#if summary.calibration.status === 'ok'}
					Calibración acumulada: {Math.round(summary.calibration.score * 100)} %
				{:else}
					La calibración aparece con 20 respuestas: faltan {summary.calibration.missing}.
				{/if}
			</p>
		</Card>
	{/if}

	<p>
		{#if summary.nextReviewInDays === null}
			No hay repasos agendados.
		{:else if summary.nextReviewInDays === 0}
			Tu próximo repaso es hoy.
		{:else}
			Días hasta tu próximo repaso: {summary.nextReviewInDays}
		{/if}
	</p>

	<div class="flex flex-wrap gap-2">
		<Button onclick={onAgain}>{es.summary.again}</Button>
		{#if mapHref}
			<a
				class="inline-flex min-h-11 items-center rounded-card px-4 py-2 font-medium text-accent hover:bg-accent-soft"
				href={mapHref}>{es.summary.map}</a
			>
		{/if}
	</div>
</section>
