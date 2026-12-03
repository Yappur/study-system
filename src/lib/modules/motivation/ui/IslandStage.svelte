<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping } from 'three';
	import type { CompanionId } from '#lib/shared/companion/catalog';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import IslandScene from './IslandScene.svelte';

	// El lienzo 3D de la isla. Solo se carga con import() desde IslandMap: Three.js y Threlte nunca
	// entran en el JS inicial de una ruta (ADR 0006 y 0007). Renderiza a demanda: sin cambios, no gasta.
	interface Props {
		view: TerritoryView;
		selected: string | null;
		companionId: CompanionId;
		reducedMotion: boolean;
		onSelect: (conceptId: string) => void;
		onLost: () => void;
	}

	let props: Props = $props();
</script>

<Canvas toneMapping={NoToneMapping} dpr={[1, 2]}>
	<IslandScene {...props} />
</Canvas>
