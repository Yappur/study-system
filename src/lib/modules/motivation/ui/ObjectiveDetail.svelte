<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import type { ObjectiveId } from '#lib/shared/kernel/ids';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';
	import type { MapNode } from '../application/get-territory-view.use-case';

	interface Props {
		node: MapNode;
		statementOf: (id: ObjectiveId) => string;
		/** Fijar la meta escribe en el diario: lo conecta la ruta con progress. */
		onSetGoal: (id: ObjectiveId) => void;
		onClose: () => void;
	}

	let { node, statementOf, onSetGoal, onClose }: Props = $props();
</script>

<Card>
	<section class="flex flex-col gap-3" aria-labelledby="detail-{node.objectiveId}">
		<header>
			<p class="text-sm text-muted">{node.conceptTitle}</p>
			<h2 id="detail-{node.objectiveId}" class="text-lg font-semibold">{node.statement}</h2>
			<p class="text-sm">{es.mastery[node.level]} · {es.map.legend[node.state]}</p>
		</header>
		<div>
			<h3 class="text-sm font-semibold text-muted">{es.map.requires}</h3>
			<p>{node.requires.length ? node.requires.map(statementOf).join(' · ') : es.map.nothing}</p>
		</div>
		<div>
			<h3 class="text-sm font-semibold text-muted">{es.map.unlocks}</h3>
			<p>{node.unlocks.length ? node.unlocks.map(statementOf).join(' · ') : es.map.nothing}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			{#if node.isGoal}
				<p class="font-medium text-accent">★ {es.map.goalSet}</p>
			{:else}
				<Button onclick={() => onSetGoal(node.objectiveId)}>{es.map.setGoal}</Button>
			{/if}
			<Button variant="ghost" onclick={onClose}>{es.map.close}</Button>
		</div>
	</section>
</Card>
