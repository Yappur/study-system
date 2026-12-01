<script lang="ts">
	import { type Component, onMount } from 'svelte';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { COMPANIONS, type CompanionId, companionModel } from '#lib/shared/companion/catalog';
	import Skeleton from '#lib/shared/ui/Skeleton.svelte';

	// El compañero en 3D (ADR 0006). Primero se ve su render WebP, enseguida y sin bloquear nada;
	// Three.js y el modelo se piden con import() y, cuando están, el 3D aparece encima. Si la carga
	// pasa de 150 ms el render lleva un shimmer suave. Si falla, queda el render.
	interface Props {
		id: CompanionId;
		/** Giro lento automático. Con prefers-reduced-motion nunca gira solo. */
		spin?: boolean;
		class?: string;
	}

	let { id, spin = true, class: extra = '' }: Props = $props();

	type StageProps = {
		url: string;
		spin: boolean;
		onReady: (url: string) => void;
		onError: (url: string) => void;
	};

	let Stage = $state<Component<StageProps> | null>(null);
	let readyUrl = $state<string | null>(null);
	let failed = $state(false);
	let reducedMotion = $state(false);

	const url = $derived(companionModel(id));
	const ready = $derived(readyUrl === url);

	onMount(() => {
		reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		import('./CompanionStage.svelte').then(
			(module) => (Stage = module.default),
			() => (failed = true)
		);
	});
</script>

<div
	class="relative aspect-square {extra}"
	role="img"
	aria-label="{COMPANIONS[id].name}, {COMPANIONS[id].species.toLowerCase()}. Arrastrá para girarlo."
>
	<Companion
		{id}
		size={256}
		class="absolute inset-0 size-full transition-opacity duration-200 {ready ? 'opacity-0' : ''}"
	/>
	<Skeleton
		loading={!ready && !failed}
		label="Cargando a {COMPANIONS[id].name}"
		class="absolute inset-[12%] rounded-full"
	/>
	{#if Stage && !failed}
		<div class="absolute inset-0 transition-opacity duration-200 {ready ? '' : 'opacity-0'}">
			<Stage
				{url}
				spin={spin && !reducedMotion}
				onReady={(loaded) => (readyUrl = loaded)}
				onError={() => (failed = true)}
			/>
		</div>
	{/if}
</div>
