<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import IslandMap from './IslandMap.svelte';
	import MapLegend from './MapLegend.svelte';
	import ZoneCard from './ZoneCard.svelte';
	import ZoneList from './ZoneList.svelte';

	// El mapa con su leyenda, la tarjeta de la zona tocada y la vista en lista accesible.
	interface Props {
		view: TerritoryView;
	}

	let { view }: Props = $props();

	let mode = $state<'map' | 'list'>('map');
	let selected = $state<string | null>(null);

	const zone = $derived(view.zones.find((z) => z.conceptId === selected) ?? null);
	const select = (id: string) => (selected = selected === id ? null : id);
</script>

<div class="flex flex-col gap-3">
	<fieldset class="flex justify-end gap-1 text-sm">
		<legend class="sr-only">Vista</legend>
		{#each [['map', es.map.viewMap], ['list', es.map.viewList]] as const as [value, label] (value)}
			<button
				type="button"
				class="min-h-11 rounded-chip px-4 font-semibold {mode === value
					? 'bg-surface-2 text-text'
					: 'text-muted'}"
				aria-pressed={mode === value}
				onclick={() => (mode = value)}>{label}</button
			>
		{/each}
	</fieldset>

	{#if mode === 'map'}
		<div class="relative overflow-hidden rounded-card border border-line bg-bg-deep">
			<IslandMap {view} {selected} onSelect={select} />
			{#if zone}
				<div class="absolute inset-x-3 top-3">
					<ZoneCard {zone} onClose={() => (selected = null)} />
				</div>
			{/if}
		</div>
		<MapLegend />
	{:else}
		<ZoneList {view} {selected} onSelect={select} />
		{#if zone}
			<ZoneCard {zone} onClose={() => (selected = null)} />
		{/if}
	{/if}
</div>
