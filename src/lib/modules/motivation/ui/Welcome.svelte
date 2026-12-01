<script lang="ts">
	import { CircleCheck, CircleHelp, Flag, Hexagon, Sparkles } from '@lucide/svelte';
	import type { TerritoryId } from '#lib/shared/kernel/ids';
	import Button from '#lib/shared/ui/Button.svelte';
	import Lupi from '#lib/shared/ui/Lupi.svelte';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { layoutHexMap } from '../domain/hex-layout';
	import type { NodeState } from '../domain/node-state';
	import HexMap from './HexMap.svelte';

	// Bienvenida, solo la primera vez (ux.md → «1. Bienvenida»). Elegir el territorio lo escribe
	// en el diario la ruta, como meta sin objetivo: el planificador sigue esa meta.
	interface Props {
		territories: readonly { id: TerritoryId; title: string; summary: string }[];
		onStart: (territoryId: TerritoryId) => void;
		busy?: boolean;
	}

	let { territories, onStart, busy = false }: Props = $props();

	let chosen = $state<TerritoryId | null>(null);
	const selected = $derived(chosen ?? territories[0]?.id ?? null);

	// Un mapa de muestra, decorativo: algunas zonas conquistadas y el resto bajo la niebla.
	const sample: TerritoryView = (() => {
		const states: NodeState[] = [
			'conquered',
			'conquered',
			'conquered',
			'progress',
			'conquered',
			'open',
			'fog',
			'fog',
			'fog',
			'fog',
			'fog',
			'fog',
			'fog',
			'fog'
		];
		const ids = states.map((_, i) => `z${i}`);
		const layout = layoutHexMap({ zones: ids, depth: new Map(ids.map((id, i) => [id, i])) });
		const zones = ids.map((id, i) => ({
			...(layout.positions.get(id) ?? { x: 0, y: 0 }),
			conceptId: id,
			title: id,
			state: states[i] ?? 'fog',
			objectives: [],
			needs: []
		}));
		return {
			territory: { id: 'muestra' as TerritoryId, title: 'Muestra', summary: '' },
			zones,
			cells: layout.cells,
			width: layout.width,
			height: layout.height,
			currentZone: null,
			flagZone: 'z0',
			count: { fog: 8, open: 1, progress: 1, conquered: 4, eroding: 0 }
		};
	})();

	const steps = [
		{ icon: CircleHelp, title: 'Respondé', note: 'sin miedo' },
		{ icon: Sparkles, title: 'Entendé', note: 'con Lupi' },
		{ icon: Flag, title: 'Conquistá', note: 'y recordá' }
	];
</script>

<section class="mx-auto flex w-full max-w-md flex-col gap-6" aria-labelledby="welcome-title">
	<div class="relative" aria-hidden="true">
		<HexMap view={sample} class="opacity-80" />
		<div class="absolute inset-0 grid place-items-center">
			<div class="flex flex-col items-center gap-1">
				<div class="grid size-32 place-items-center rounded-full bg-bg/80 ring-2 ring-line">
					<Lupi size={112} />
				</div>
				<p class="text-sm font-bold text-primary">Hola, soy Lupi</p>
			</div>
		</div>
	</div>

	<header class="flex flex-col gap-2 text-center">
		<h1 id="welcome-title" class="font-display text-4xl font-extrabold">Aprendé explorando</h1>
		<p class="text-text-soft">
			Cada tema es un mapa cubierto de niebla. Cada pregunta que respondés la despeja. Yo te guío
			para que no te pierdas.
		</p>
	</header>

	<ol class="grid grid-cols-3 gap-2 text-center">
		{#each steps as step (step.title)}
			<li class="flex flex-col items-center gap-1">
				<span class="grid size-11 place-items-center rounded-field bg-surface-2 text-primary">
					<step.icon size={20} aria-hidden="true" />
				</span>
				<span class="text-sm font-bold">{step.title}</span>
				<span class="text-xs text-muted">{step.note}</span>
			</li>
		{/each}
	</ol>

	<fieldset class="flex flex-col gap-2">
		<legend class="mb-2 text-sm font-semibold text-muted">¿Qué querés explorar?</legend>
		{#each territories as territory (territory.id)}
			<label
				class="flex min-h-16 cursor-pointer items-center gap-3 rounded-field border border-line bg-surface p-3 has-checked:border-primary has-checked:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-primary"
			>
				<input
					class="sr-only"
					type="radio"
					name="territory"
					value={territory.id}
					checked={selected === territory.id}
					onchange={() => (chosen = territory.id)}
				/>
				<Hexagon size={32} class="shrink-0 fill-primary text-primary" aria-hidden="true" />
				<span class="flex flex-1 flex-col">
					<span class="font-bold">{territory.title}</span>
					<span class="text-xs text-muted">{territory.summary}</span>
				</span>
				{#if selected === territory.id}
					<CircleCheck size={22} class="shrink-0 text-primary" aria-hidden="true" />
				{/if}
			</label>
		{/each}
	</fieldset>

	<Button disabled={!selected || busy} onclick={() => selected && onStart(selected)}>
		Empezar a explorar
	</Button>
	<p class="text-center text-xs text-muted">
		Sin cuentas ni configuraciones. Tu progreso se guarda en este dispositivo.
	</p>
</section>
