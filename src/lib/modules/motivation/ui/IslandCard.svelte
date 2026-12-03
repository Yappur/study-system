<script lang="ts">
	import Chip from '#lib/shared/ui/Chip.svelte';
	import ProgressBar from '#lib/shared/ui/ProgressBar.svelte';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import IslandGlyph from './IslandGlyph.svelte';

	// Una isla del archipiélago: el dibujo del terreno, su nombre y cuánto se despejó. Abrirla es
	// una acción (elige la isla), por eso es un botón y no un enlace.
	interface Props {
		view: TerritoryView;
		disabled?: boolean;
		onOpen: () => void;
	}

	let { view, disabled = false, onOpen }: Props = $props();

	const total = $derived(view.zones.length);
	const done = $derived(view.count.conquered + view.count.eroding);
	const touched = $derived(done + view.count.progress);
	const status = $derived(
		total > 0 && done === total
			? { label: 'Completa', tone: 'leaf' as const }
			: touched === 0
				? { label: 'Sin empezar', tone: 'sand' as const }
				: { label: 'En curso', tone: 'progress' as const }
	);
</script>

<button
	type="button"
	{disabled}
	onclick={onOpen}
	class="flex w-full cursor-pointer flex-col gap-4 rounded-card border border-line bg-surface p-4 text-left transition hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text active:scale-[0.99] disabled:cursor-wait"
>
	<div
		class="rounded-field bg-linear-to-b from-sea-top via-sea-mid to-sea-deep px-6 pt-4 pb-3"
	>
		<IslandGlyph zones={view.zones} class="mx-auto max-h-44" />
	</div>
	<div class="flex flex-col gap-3">
		<Chip tone={status.tone} class="self-start">{status.label}</Chip>
		<div class="flex flex-col gap-1">
			<h2 class="text-lg leading-tight font-bold">{view.territory.title}</h2>
			<p class="line-clamp-2 text-sm text-muted">{view.territory.summary}</p>
		</div>
		<div class="flex flex-col gap-2">
			<ProgressBar value={done} max={total} label="Zonas conquistadas de {view.territory.title}" />
			<p class="text-xs font-bold text-muted">
				{done} de {total} zonas
				{#if view.count.eroding > 0}
					· {view.count.eroding} para repasar
				{/if}
			</p>
		</div>
	</div>
</button>
