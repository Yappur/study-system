<script lang="ts">
	import { type Component, onMount } from 'svelte';
	import type { CompanionId } from '#lib/shared/companion/catalog';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Skeleton from '#lib/shared/ui/Skeleton.svelte';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import HexMap from './HexMap.svelte';

	// El mapa de la isla (ADR 0007). Si el dispositivo aguanta, es el mapa 3D con hexágonos de
	// altura; si no (sin WebGL2, poca memoria, ahorro de datos) o si algo falla, es el mapa SVG de
	// siempre. Three.js se pide con import(): nunca entra en el JS inicial de la ruta.
	interface Props {
		view: TerritoryView;
		selected?: string | null;
		onSelect?: (conceptId: string) => void;
		class?: string;
	}

	let { view, selected = null, onSelect = () => {}, class: extra = '' }: Props = $props();

	type StageProps = {
		view: TerritoryView;
		selected: string | null;
		companionId: CompanionId;
		reducedMotion: boolean;
		onSelect: (conceptId: string) => void;
		onLost: () => void;
	};

	let mode = $state<'checking' | '3d' | 'svg'>('checking');
	let Stage = $state<Component<StageProps> | null>(null);
	let reducedMotion = $state(false);
	const companion = getCompanion();

	/** WebGL2, memoria suficiente y sin ahorro de datos: lo mínimo para que el 3D valga la pena. */
	function canRender3d(): boolean {
		try {
			const probe = document.createElement('canvas').getContext('webgl2');
			if (!probe) return false;
			probe.getExtension('WEBGL_lose_context')?.loseContext();
		} catch {
			return false;
		}
		const nav = navigator as Navigator & {
			deviceMemory?: number;
			connection?: { saveData?: boolean };
		};
		if (nav.connection?.saveData) return false;
		return nav.deviceMemory === undefined || nav.deviceMemory >= 2;
	}

	onMount(() => {
		reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!canRender3d()) {
			mode = 'svg';
			return;
		}
		mode = '3d';
		import('./IslandStage.svelte').then(
			(module) => (Stage = module.default),
			() => (mode = 'svg')
		);
	});

	const summary = $derived(
		`${es.map.title}: ${view.territory.title}. ${view.count.conquered} zonas conquistadas, ` +
			`${view.count.progress} en curso, ${view.count.eroding} que se están borrando, ` +
			`${view.count.open} por explorar, ${view.count.fog} bajo la niebla.`
	);
</script>

{#if mode === 'svg'}
	<HexMap {view} {selected} {onSelect} class={extra} />
{:else}
	<div class="relative {extra}">
		<div
			class="relative aspect-[4/5] overflow-hidden bg-linear-to-b from-sea-top via-sea-mid to-sea-deep sm:aspect-[4/3]"
			role="img"
			aria-label={summary}
		>
			{#if Stage}
				<Stage
					{view}
					{selected}
					{reducedMotion}
					companionId={companion.current.id}
					{onSelect}
					onLost={() => (mode = 'svg')}
				/>
			{:else}
				<Skeleton loading label="Cargando el mapa" class="absolute inset-0 bg-transparent" />
			{/if}
		</div>
		<!-- Mismo recorrido que el mapa SVG para teclado y lectores de pantalla: un botón por zona. -->
		<ul class="sr-only">
			{#each view.zones as zone (zone.conceptId)}
				<li>
					<button
						type="button"
						aria-pressed={selected === zone.conceptId}
						onclick={() => onSelect(zone.conceptId)}
					>
						{zone.title}. {es.map.state[zone.state]}
					</button>
				</li>
			{/each}
		</ul>
	</div>
{/if}
