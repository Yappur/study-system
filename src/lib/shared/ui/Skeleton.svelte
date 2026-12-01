<script lang="ts">
	// Skeleton (ux.md → «Cargas y skeletons»): solo donde algo realmente carga y solo si tarda más
	// de 150 ms; antes de eso no se muestra nada, para que una carga rápida no parpadee.
	interface Props {
		loading: boolean;
		/** Qué está cargando, para lectores de pantalla. Sin él, el skeleton es decorativo. */
		label?: string;
		class?: string;
	}

	let { loading, label, class: extra = '' }: Props = $props();

	const DELAY_MS = 150;
	let shown = $state(false);

	$effect(() => {
		if (!loading) {
			shown = false;
			return;
		}
		const timer = setTimeout(() => (shown = true), DELAY_MS);
		return () => clearTimeout(timer);
	});
</script>

{#if shown}
	{#if label}
		<div class="shimmer {extra}" role="status" aria-label={label}></div>
	{:else}
		<div class="shimmer {extra}" aria-hidden="true"></div>
	{/if}
{/if}

<style>
	.shimmer {
		background: linear-gradient(
			100deg,
			transparent 30%,
			color-mix(in srgb, var(--color-text) 9%, transparent) 50%,
			transparent 70%
		);
		background-size: 250% 100%;
		animation: shimmer 1.6s ease-in-out infinite;
	}

	@keyframes shimmer {
		from {
			background-position: 120% 0;
		}
		to {
			background-position: -120% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shimmer {
			animation: none;
			background: color-mix(in srgb, var(--color-text) 6%, transparent);
		}
	}
</style>
