<script lang="ts">
	import type { ObjectiveDetails } from '#lib/modules/knowledge';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import MathText from '#lib/shared/ui/MathText.svelte';

	// Explicación por niveles: de la intuición a lo formal, de a uno y a pedido. Llega después
	// del sondeo, así nunca es lectura sin un intento previo (pedagogy.md, principio 1).
	interface Props {
		details: ObjectiveDetails;
		busy: boolean;
		onDone: () => void;
	}

	let { details, busy, onDone }: Props = $props();

	const ORDER = ['intuition', 'analogy', 'example', 'formal', 'limits'] as const;

	const levels = $derived(
		ORDER.map((key) => ({ key, text: details.concept.explanations[key].trim() })).filter(
			(level) => level.text.length > 0
		)
	);
	let visible = $state(1);
</script>

<article class="flex flex-col gap-4">
	<header class="flex flex-col gap-1">
		<p class="self-start rounded-chip bg-progress-fill px-3 py-1 text-xs font-bold text-progress">
			{es.session.newZone} · {details.concept.title}
		</p>
		<h2 class="mt-2 font-display text-2xl font-extrabold">{details.concept.title}</h2>
		<p class="text-text-soft"><MathText text={details.objective.statement} /></p>
	</header>

	<div class="rounded-card border border-primary/40 bg-primary/10 p-4">
		<h3 class="text-xs font-bold tracking-wide text-primary uppercase">
			{es.explanation.whyItMatters}
		</h3>
		<p class="mt-1"><MathText text={details.concept.whyItMatters} /></p>
	</div>

	{#each levels.slice(0, visible) as level (level.key)}
		<section class="flex flex-col gap-1 rounded-card border border-line bg-surface p-4">
			<h3 class="text-xs font-bold tracking-wide text-muted uppercase">
				{es.explanation.levels[level.key]}
			</h3>
			<p class="leading-relaxed whitespace-pre-line"><MathText text={level.text} /></p>
		</section>
	{/each}

	<div class="flex flex-col gap-2">
		{#if visible < levels.length}
			<Button variant="secondary" onclick={() => visible++}>{es.explanation.another}</Button>
		{/if}
		<Button onclick={onDone} disabled={busy}>{es.session.next}</Button>
	</div>
</article>
