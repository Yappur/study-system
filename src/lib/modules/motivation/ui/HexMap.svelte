<script lang="ts">
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { es } from '#lib/shared/i18n/es';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { HEX_SIZE, hexPoints } from '../domain/hex-layout';
	import { ZONE_STYLE } from './zone-style';

	// Mapa hexagonal (ux.md → «El mapa hexagonal»). El dibujo es un SVG con role="img" y un resumen
	// en palabras; encima van botones HTML reales, uno por zona, para tocar o navegar con teclado.
	interface Props {
		view: TerritoryView;
		selected?: string | null;
		/** Zonas que brillan, por ejemplo las ganadas en la sesión. */
		glow?: readonly string[];
		onSelect?: (conceptId: string) => void;
		class?: string;
	}

	let { view, selected = null, glow = [], onSelect, class: extra = '' }: Props = $props();

	const uid = $props.id();
	const ref = (name: string) => `map-${uid}-${name}`;

	const fogZones = $derived(view.zones.filter((z) => z.state === 'fog'));
	const current = $derived(view.zones.find((z) => z.conceptId === view.currentZone) ?? null);
	const flag = $derived(view.zones.find((z) => z.conceptId === view.flagZone) ?? null);

	const summary = $derived(
		[
			`${view.count.conquered} zonas conquistadas`,
			`${view.count.progress} en curso`,
			`${view.count.eroding} que se están borrando`,
			`${view.count.open} por explorar`,
			`${view.count.fog} bajo la niebla`
		].join(', ')
	);

	const pct = (value: number, total: number) => `${(value / total) * 100}%`;
</script>

<div class="relative {extra}">
	<svg
		viewBox="0 0 {view.width} {view.height}"
		class="block h-auto w-full"
		role="img"
		aria-label="{es.map.title}: {view.territory.title}. {summary}."
	>
		<defs>
			<pattern
				id={ref('erode')}
				width="8"
				height="8"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<rect width="8" height="8" class="fill-erode" />
				<rect width="3" height="8" class="fill-erode-stripe" />
			</pattern>
			<filter id={ref('fog-a')} x="0" y="0" width="100%" height="100%">
				<feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="4" />
				<feColorMatrix values="0 0 0 0 0.86  0 0 0 0 0.9  0 0 0 0 1  0 0 0 1.7 -0.45" />
			</filter>
			<filter id={ref('fog-b')} x="0" y="0" width="100%" height="100%">
				<feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="9" />
				<feColorMatrix values="0 0 0 0 0.78  0 0 0 0 0.84  0 0 0 0 0.96  0 0 0 1.5 -0.5" />
			</filter>
			<filter id={ref('soft')}>
				<feGaussianBlur stdDeviation={HEX_SIZE * 0.45} />
			</filter>
			<mask id={ref('fog-mask')}>
				<g filter="url(#{ref('soft')})">
					{#each fogZones as zone (zone.conceptId)}
						<polygon points={hexPoints(zone, HEX_SIZE * 1.25)} fill="white" />
					{/each}
				</g>
			</mask>
		</defs>

		<rect width={view.width} height={view.height} class="fill-bg-deep" />
		{#each view.cells as cell (`${cell.x},${cell.y}`)}
			<polygon points={hexPoints(cell, HEX_SIZE - 2)} class="fill-none stroke-grid" stroke-width="1" />
		{/each}

		{#each view.zones as zone (zone.conceptId)}
			{@const style = ZONE_STYLE[zone.state]}
			<polygon
				points={hexPoints(zone, HEX_SIZE - 3)}
				class="{zone.mastered ? 'fill-violet stroke-text/50' : style.hex} {glow.includes(zone.conceptId) ? 'zone-glow' : ''}"
				fill={zone.state === 'eroding' ? `url(#${ref('erode')})` : undefined}
				stroke-width={selected === zone.conceptId ? 4 : 2}
				stroke-dasharray={style.dashed ? '5 4' : undefined}
				stroke-linejoin="round"
			/>
		{/each}

		{#if fogZones.length}
			<g mask="url(#{ref('fog-mask')})" class="pointer-events-none">
				<rect
					class="fog-drift-a"
					x={-HEX_SIZE * 2}
					y={-HEX_SIZE}
					width={view.width + HEX_SIZE * 4}
					height={view.height + HEX_SIZE * 2}
					filter="url(#{ref('fog-a')})"
				/>
				<rect
					class="fog-drift-b"
					x={-HEX_SIZE * 2}
					y={-HEX_SIZE}
					width={view.width + HEX_SIZE * 4}
					height={view.height + HEX_SIZE * 2}
					filter="url(#{ref('fog-b')})"
					opacity="0.7"
				/>
			</g>
		{/if}

		{#if flag && flag.conceptId !== current?.conceptId}
			<g class="stroke-leaf-ink" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
				<path d="M{flag.x - 6} {flag.y + 11} V{flag.y - 12}" fill="none" />
				<path
					d="M{flag.x - 6} {flag.y - 12} H{flag.x + 8} L{flag.x + 4} {flag.y - 6} L{flag.x + 8} {flag.y} H{flag.x - 6}"
					class="fill-leaf-ink"
				/>
			</g>
		{/if}

		{#if current}
			<circle
				cx={current.x}
				cy={current.y}
				r={HEX_SIZE * 0.95}
				class="companion-halo fill-none stroke-progress"
				stroke-width="3"
			/>
		{/if}
	</svg>

	{#if current}
		<div
			class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
			style:left={pct(current.x, view.width)}
			style:top={pct(current.y, view.height)}
			style:width={pct(HEX_SIZE * 1.5, view.width)}
		>
			<Companion size={120} class="h-auto w-full" />
		</div>
	{/if}

	{#if onSelect}
		{#each view.zones as zone (zone.conceptId)}
			<button
				type="button"
				class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-3 focus-visible:outline-text"
				style:left={pct(zone.x, view.width)}
				style:top={pct(zone.y, view.height)}
				style:width={pct(HEX_SIZE * 1.6, view.width)}
				style:aspect-ratio="1"
				aria-label="{zone.title}. {es.map.state[zone.state]}"
				aria-pressed={selected === zone.conceptId}
				onclick={() => onSelect(zone.conceptId)}
			></button>
		{/each}
	{/if}
</div>

<style>
	.fog-drift-a {
		animation: drift-a 22s ease-in-out infinite alternate;
	}
	.fog-drift-b {
		animation: drift-b 30s ease-in-out infinite alternate;
	}
	@keyframes drift-a {
		to {
			transform: translate(36px, -10px);
		}
	}
	@keyframes drift-b {
		to {
			transform: translate(-28px, 12px);
		}
	}
	.companion-halo {
		transform-box: fill-box;
		transform-origin: center;
		animation: halo 1.8s ease-out infinite;
	}
	@keyframes halo {
		from {
			opacity: 0.9;
			transform: scale(0.9);
		}
		to {
			opacity: 0;
			transform: scale(1.35);
		}
	}
	/* Al conquistar una zona el brillo pulsa dos veces (ux.md → «Movimiento»). */
	.zone-glow {
		animation: glow 0.9s ease-in-out 2;
	}
	@keyframes glow {
		50% {
			filter: drop-shadow(0 0 10px var(--color-primary)) brightness(1.25);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fog-drift-a,
		.fog-drift-b,
		.companion-halo,
		.zone-glow {
			animation: none;
		}
	}
</style>
