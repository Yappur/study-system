<script lang="ts">
	import { type CompanionId, companionImage } from './catalog';
	import { getCompanion } from './companion-context';

	// El compañero en tamaño chico: su render WebP, sin Three.js (ADR 0006). Sin `id` muestra el
	// elegido. Triste = el mismo render, inclinado y algo apagado.
	interface Props {
		size?: number;
		mood?: 'happy' | 'sad';
		id?: CompanionId;
		class?: string;
	}

	let { size = 64, mood = 'happy', id, class: extra = '' }: Props = $props();

	const companion = getCompanion();
	const shown = $derived(id ?? companion.current.id);
</script>

<img
	src={companionImage(shown)}
	alt=""
	width={size}
	height={size}
	decoding="async"
	draggable="false"
	class="select-none {mood === 'sad' ? 'sad' : ''} {extra}"
/>

<style>
	.sad {
		filter: saturate(0.65) brightness(0.92);
		transform: rotate(-8deg);
	}
</style>
