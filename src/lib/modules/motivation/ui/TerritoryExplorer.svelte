<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import type { ObjectiveId } from '#lib/shared/kernel/ids';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { NODE_STATES, NODE_STYLE } from './node-style';
	import ObjectiveDetail from './ObjectiveDetail.svelte';
	import TerritoryList from './TerritoryList.svelte';
	import TerritoryMap from './TerritoryMap.svelte';

	interface Props {
		view: TerritoryView;
		onSetGoal: (id: ObjectiveId) => void;
	}

	let { view, onSetGoal }: Props = $props();

	let mode = $state<'map' | 'list'>('map');
	let selected = $state<ObjectiveId | null>(null);

	const node = $derived(view.nodes.find((n) => n.objectiveId === selected) ?? null);
	const statement = $derived(new Map(view.nodes.map((n) => [n.objectiveId, n.statement])));
</script>

<div class="flex flex-col gap-4">
	<div class="flex gap-2">
		<button
			type="button"
			class="min-h-11 rounded-card px-4 {mode === 'map' ? 'bg-accent text-white' : 'text-accent'}"
			aria-pressed={mode === 'map'}
			onclick={() => (mode = 'map')}>{es.map.viewMap}</button
		>
		<button
			type="button"
			class="min-h-11 rounded-card px-4 {mode === 'list' ? 'bg-accent text-white' : 'text-accent'}"
			aria-pressed={mode === 'list'}
			onclick={() => (mode = 'list')}>{es.map.viewList}</button
		>
	</div>

	{#if mode === 'map'}
		<TerritoryMap {view} {selected} onSelect={(id) => (selected = id)} />
		<ul class="flex flex-wrap gap-2 text-xs">
			{#each NODE_STATES as state (state)}
				<li class="rounded-full px-2 py-0.5 {NODE_STYLE[state].chip}">{es.map.legend[state]}</li>
			{/each}
		</ul>
	{:else}
		<TerritoryList {view} {selected} onSelect={(id) => (selected = id)} />
	{/if}

	{#if node}
		<ObjectiveDetail
			{node}
			statementOf={(id) => statement.get(id) ?? id}
			{onSetGoal}
			onClose={() => (selected = null)}
		/>
	{/if}
</div>
