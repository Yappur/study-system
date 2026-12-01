<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import type { ObjectiveId } from '#lib/shared/kernel/ids';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { NODE_STYLE } from './node-style';

	// Mapa en SVG (≤ 300 nodos, architecture.md). Cada nodo es un botón: se opera con teclado y
	// tiene nombre accesible; la vista en lista es la alternativa completa.
	interface Props {
		view: TerritoryView;
		selected: ObjectiveId | null;
		onSelect: (id: ObjectiveId) => void;
	}

	let { view, selected, onSelect }: Props = $props();

	const RADIUS = 26;
	const LABEL_MAX = 24;

	const position = $derived(new Map(view.nodes.map((n) => [n.objectiveId, n])));
	const edges = $derived(
		view.nodes.flatMap((node) =>
			node.requires.flatMap((from) => {
				const start = position.get(from);
				return start ? [{ key: `${from}->${node.objectiveId}`, start, end: node }] : [];
			})
		)
	);

	const label = (text: string) =>
		text.length > LABEL_MAX ? `${text.slice(0, LABEL_MAX - 1).trimEnd()}…` : text;

	function onKey(event: KeyboardEvent, id: ObjectiveId) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onSelect(id);
		}
	}
</script>

<svg class="h-auto w-full" viewBox="0 0 {view.width} {view.height}">
	<title>{es.map.title}: {view.territory.title}</title>
	{#each edges as edge (edge.key)}
		<line
			class="stroke-line"
			stroke-width="2"
			x1={edge.start.x}
			y1={edge.start.y + RADIUS}
			x2={edge.end.x}
			y2={edge.end.y - RADIUS}
		/>
	{/each}

	{#each view.nodes as node (node.objectiveId)}
		{@const style = NODE_STYLE[node.state]}
		<!-- biome-ignore lint/a11y/useSemanticElements: SVG no tiene <button>; el rol y el teclado se agregan a mano. -->
		<g
			class="cursor-pointer outline-none focus-visible:[&>circle]:stroke-ink"
			role="button"
			tabindex="0"
			aria-label="{node.statement}. {es.map.legend[node.state]}"
			aria-pressed={selected === node.objectiveId}
			data-state={node.state}
			onclick={() => onSelect(node.objectiveId)}
			onkeydown={(event) => onKey(event, node.objectiveId)}
		>
			<title>{node.statement}</title>
			<circle
				class="{style.fill} {style.stroke}"
				stroke-width={selected === node.objectiveId ? 5 : 3}
				cx={node.x}
				cy={node.y}
				r={RADIUS}
			/>
			{#if node.isGoal}
				<text x={node.x} y={node.y + 6} text-anchor="middle" class="fill-ink text-lg">★</text>
			{/if}
			<text
				x={node.x}
				y={node.y + RADIUS + 18}
				text-anchor="middle"
				class="text-sm {node.state === 'fog' ? 'fill-muted' : 'fill-ink'}"
			>
				{node.state === 'fog' ? node.conceptTitle : label(node.statement)}
			</text>
		</g>
	{/each}
</svg>
