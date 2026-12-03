<script lang="ts">
	import { type GlyphZone, layoutIslandGlyph } from '../domain/island-glyph';
	import { TERRAIN_FILL } from './zone-style';

	// Dibujo isométrico chico de una isla: un prisma por zona, más alto cuanto más lejos de las
	// raíces, y nubes sobre lo que sigue bajo la niebla. Es decorativo: la tarjeta cuenta lo mismo
	// con palabras.
	interface Props {
		zones: readonly GlyphZone[];
		class?: string;
	}

	let { zones, class: extra = '' }: Props = $props();

	const uid = $props.id();
	const glyph = $derived(layoutIslandGlyph(zones));
	const side = (state: GlyphZone['state'], percent: number) =>
		`color-mix(in srgb, ${TERRAIN_FILL[state]} ${percent}%, black)`;
</script>

<svg
	viewBox="0 0 {glyph.width} {glyph.height}"
	class="block h-auto w-full {extra}"
	style:max-width="{glyph.width * 1.5}px"
	aria-hidden="true"
>
	<defs>
		<radialGradient id="cloud-{uid}">
			<stop offset="0" stop-color="white" stop-opacity="0.97" />
			<stop offset="1" stop-color="white" stop-opacity="0" />
		</radialGradient>
	</defs>
	{#each glyph.cells as cell (cell.id)}
		<polygon points={cell.left} style:fill={side(cell.state, 74)} />
		<polygon points={cell.right} style:fill={side(cell.state, 56)} />
		<polygon
			points={cell.top}
			style:fill={TERRAIN_FILL[cell.state]}
			stroke="white"
			stroke-opacity="0.38"
			stroke-linejoin="round"
		/>
		{#if cell.cloud}
			<ellipse
				cx={cell.cloud.cx}
				cy={cell.cloud.cy}
				rx={cell.cloud.rx}
				ry={cell.cloud.ry}
				fill="url(#cloud-{uid})"
			/>
		{/if}
	{/each}
</svg>
