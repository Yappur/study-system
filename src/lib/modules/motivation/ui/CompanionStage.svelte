<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping } from 'three';
	import CompanionScene from './CompanionScene.svelte';

	// El lienzo 3D. Solo se carga con import() desde CompanionView: Three.js y Threlte nunca entran
	// en el JS inicial de una ruta (ADR 0006). Arrastrar en horizontal lo hace girar.
	interface Props {
		url: string;
		spin: boolean;
		onReady: (url: string) => void;
		onError: (url: string) => void;
	}

	let { url, spin, onReady, onError }: Props = $props();

	let dragYaw = $state(0);
	let dragging = $state(false);
	let lastX = 0;

	function down(event: PointerEvent) {
		dragging = true;
		lastX = event.clientX;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (!dragging) return;
		dragYaw += (event.clientX - lastX) * 0.012;
		lastX = event.clientX;
	}
</script>

<div
	class="size-full touch-pan-y {dragging ? 'cursor-grabbing' : 'cursor-grab'}"
	role="presentation"
	onpointerdown={down}
	onpointermove={move}
	onpointerup={() => (dragging = false)}
	onpointercancel={() => (dragging = false)}
>
	<Canvas toneMapping={NoToneMapping} dpr={[1, 2]}>
		<CompanionScene {url} spin={spin && !dragging} {dragYaw} {onReady} {onError} />
	</Canvas>
</div>
