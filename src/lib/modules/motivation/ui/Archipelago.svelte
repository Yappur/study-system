<script lang="ts">
	import type { Snippet } from "svelte";
	import type { TerritoryId } from '#lib/shared/kernel/ids';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import IslandCard from './IslandCard.svelte';

	// El archipiélago: una tarjeta por isla publicada. La isla en curso va primero. Que una isla
	// esté bloqueada por progresión o todavía sin publicar llega con los datos de la fase 4.
	interface Props {
		islands: readonly TerritoryView[];
		/** La isla de la última meta del diario, si hay. */
		currentId: TerritoryId | null;
		busy?: boolean;
		/** Lo que va a la derecha del título, por ejemplo la racha. */
		actions?: Snippet;
		onOpen: (territoryId: TerritoryId) => void;
	}

	let { islands, currentId, busy = false, actions, onOpen }: Props = $props();

	const ordered = $derived(
		[...islands].sort(
			(a, b) => Number(b.territory.id === currentId) - Number(a.territory.id === currentId)
		)
	);
	const cleared = $derived(
		islands.reduce((sum, v) => sum + v.count.conquered + v.count.eroding, 0)
	);
</script>

<section class="flex flex-col gap-5" aria-labelledby="archipelago-title">
	<header class="flex items-start justify-between gap-3">
		<div class="flex flex-col gap-1">
			<h1 id="archipelago-title" class="text-2xl leading-tight font-bold sm:text-3xl">Tu archipiélago</h1>
			<p class="text-text-soft">
				{islands.length}
				{islands.length === 1 ? 'isla' : 'islas'} · {cleared}
				{cleared === 1 ? 'zona despejada' : 'zonas despejadas'}
			</p>
		</div>
		{@render actions?.()}
	</header>
	<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		{#each ordered as view (view.territory.id)}
			<li>
				<IslandCard {view} disabled={busy} onOpen={() => onOpen(view.territory.id)} />
			</li>
		{/each}
	</ul>
</section>
