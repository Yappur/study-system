<script lang="ts">
	import { Check, X } from '@lucide/svelte';
	import { es } from '#lib/shared/i18n/es';
	import type { MapZone } from '../application/get-territory-view.use-case';

	// Tarjeta clara que abre una zona (ux.md): nombre, estado y qué zonas necesita.
	interface Props {
		zone: MapZone;
		onClose: () => void;
	}

	let { zone, onClose }: Props = $props();
</script>

<section
	class="relative rounded-card bg-text p-4 pr-12 text-bg shadow-lg"
	aria-labelledby="zone-{zone.conceptId}"
>
	<p class="text-xs font-bold uppercase tracking-wide opacity-70">{es.map.state[zone.state]}</p>
	<h2 id="zone-{zone.conceptId}" class="text-lg font-extrabold">{zone.title}</h2>
	<p class="mt-1 text-sm">
		<span class="font-semibold">{es.map.needs}:</span>
		{#if zone.needs.length}
			{#each zone.needs as need, i (need.conceptId)}
				{#if i > 0}<span aria-hidden="true"> · </span>{/if}
				<span class="inline-flex items-center gap-0.5">
					{need.title}
					{#if need.done}
						<Check size={14} strokeWidth={3} aria-label="conquistada" />
					{/if}
				</span>
			{/each}
		{:else}
			{es.map.nothing}
		{/if}
	</p>
	<button
		type="button"
		class="absolute top-2 right-2 grid size-11 place-items-center rounded-full hover:bg-bg/10"
		aria-label={es.map.close}
		onclick={onClose}
	>
		<X size={20} />
	</button>
</section>
