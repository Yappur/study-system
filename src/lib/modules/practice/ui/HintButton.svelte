<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import type { PracticeItem } from '../domain/exercise';
	import { getNextHint } from '../domain/hint-ladder';

	interface Props {
		item: PracticeItem;
		hintsUsed: number;
		disabled: boolean;
	}

	let { item, hintsUsed = $bindable(), disabled }: Props = $props();

	const shown = $derived(
		Array.from({ length: hintsUsed }, (_, i) => getNextHint(item, i)).filter(
			(hint): hint is string => hint !== null
		)
	);
	const hasMore = $derived(getNextHint(item, hintsUsed) !== null);
</script>

{#if shown.length > 0}
	<ul class="flex flex-col gap-2" aria-live="polite">
		{#each shown as hint, index (index)}
			<li class="rounded-card border border-accent bg-accent-soft px-4 py-2">💡 {hint}</li>
		{/each}
	</ul>
{/if}
{#if hasMore && !disabled}
	<Button variant="ghost" onclick={() => hintsUsed++}>{es.exercise.hint}</Button>
{:else if hintsUsed > 0 && !hasMore && !disabled}
	<p class="text-sm text-muted">{es.exercise.noMoreHints}</p>
{/if}
