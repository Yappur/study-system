<script lang="ts">
	import type { ObjectiveDetails } from '#lib/modules/knowledge';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';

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
	<header>
		<h2 class="text-xl font-semibold">{details.concept.title}</h2>
		<p class="text-muted">{details.objective.statement}</p>
	</header>

	<Card tone="accent">
		<h3 class="text-sm font-semibold text-muted">{es.explanation.whyItMatters}</h3>
		<p>{details.concept.whyItMatters}</p>
	</Card>

	{#each levels.slice(0, visible) as level (level.key)}
		<section class="flex flex-col gap-1">
			<h3 class="text-sm font-semibold text-muted">{es.explanation.levels[level.key]}</h3>
			<p class="whitespace-pre-line">{level.text}</p>
		</section>
	{/each}

	<div class="flex flex-wrap gap-2">
		{#if visible < levels.length}
			<Button variant="secondary" onclick={() => visible++}>{es.explanation.another}</Button>
		{/if}
		<Button onclick={onDone} disabled={busy}>{es.session.next}</Button>
	</div>
</article>
