<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { ZONE_STYLE } from './zone-style';

	// Alternativa accesible al mapa (conventions.md): las mismas zonas, desde las raíces.
	interface Props {
		view: TerritoryView;
		selected: string | null;
		onSelect: (conceptId: string) => void;
	}

	let { view, selected, onSelect }: Props = $props();

	const ordered = $derived([...view.zones].sort((a, b) => b.y - a.y || a.x - b.x));
</script>

<ul class="flex flex-col gap-2">
	{#each ordered as zone (zone.conceptId)}
		<li>
			<button
				type="button"
				class="flex min-h-11 w-full items-center justify-between gap-3 rounded-field border bg-surface px-4 py-2 text-left {selected ===
				zone.conceptId
					? 'border-primary'
					: 'border-line'}"
				aria-pressed={selected === zone.conceptId}
				onclick={() => onSelect(zone.conceptId)}
			>
				<span>{zone.title}</span>
				<span class="shrink-0 rounded-chip px-2 py-0.5 text-xs {ZONE_STYLE[zone.state].chip}">
					{es.map.state[zone.state]}
				</span>
			</button>
		</li>
	{/each}
</ul>
