<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import type { ObjectiveId } from '#lib/shared/kernel/ids';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { NODE_STYLE } from './node-style';

	// Alternativa accesible al mapa (conventions.md): el mismo contenido, en orden de capas.
	interface Props {
		view: TerritoryView;
		selected: ObjectiveId | null;
		onSelect: (id: ObjectiveId) => void;
	}

	let { view, selected, onSelect }: Props = $props();
</script>

<ul class="flex flex-col gap-2">
	{#each view.nodes as node (node.objectiveId)}
		<li>
			<button
				type="button"
				class="flex min-h-11 w-full items-center justify-between gap-3 rounded-card border bg-card px-4 py-2 text-left {selected ===
				node.objectiveId
					? 'border-accent'
					: 'border-line'}"
				aria-pressed={selected === node.objectiveId}
				onclick={() => onSelect(node.objectiveId)}
			>
				<span>
					{#if node.isGoal}<span aria-hidden="true">★ </span>{/if}{node.statement}
				</span>
				<span class="shrink-0 rounded-full px-2 py-0.5 text-xs {NODE_STYLE[node.state].chip}">
					{es.map.state[node.state]}
				</span>
			</button>
		</li>
	{/each}
</ul>
