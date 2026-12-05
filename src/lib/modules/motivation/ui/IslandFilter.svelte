<script lang="ts">
	import { Search } from '@lucide/svelte';
	import type { TerritoryCategory } from '#lib/modules/knowledge';
	import { es } from '#lib/shared/i18n/es';

	// Buscador y categorías de islas. Solo se ofrecen las categorías que tienen alguna.
	interface Props {
		islands: readonly { category?: TerritoryCategory | undefined }[];
		text: string;
		category: TerritoryCategory | null;
	}

	let { islands, text = $bindable(), category = $bindable() }: Props = $props();

	const categories = $derived([
		...new Set(islands.flatMap((island) => (island.category ? [island.category] : [])))
	]);
	const options = $derived([null, ...categories]);
</script>

<div class="flex flex-col gap-3">
	<label
		class="flex min-h-12 items-center gap-2 rounded-field border border-line bg-surface px-3 has-focus-visible:outline-2 has-focus-visible:outline-primary"
	>
		<Search size={18} class="shrink-0 text-muted" aria-hidden="true" />
		<span class="sr-only">{es.islandFilter.search}</span>
		<input
			type="search"
			class="min-w-0 flex-1 bg-transparent text-text outline-none placeholder:text-muted"
			placeholder={es.islandFilter.search}
			bind:value={text}
		/>
	</label>
	{#if categories.length > 1}
		<fieldset class="flex flex-wrap gap-2">
			<legend class="sr-only">{es.islandFilter.category}</legend>
			{#each options as option (option)}
				<button
					type="button"
					class="min-h-11 cursor-pointer rounded-chip border border-line bg-surface px-4 text-sm font-bold aria-pressed:border-text aria-pressed:bg-text aria-pressed:text-bg"
					aria-pressed={category === option}
					onclick={() => (category = option)}
				>
					{option ? es.islandFilter.categories[option] : es.islandFilter.all}
				</button>
			{/each}
		</fieldset>
	{/if}
</div>
