<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import MathText from '#lib/shared/ui/MathText.svelte';
	import ConfidenceBet from '../ConfidenceBet.svelte';

	// Dorso de una tarjeta: primero se apuesta, después se da vuelta y recién ahí el usuario se
	// corrige. La apuesta queda fija al dar vuelta, para que no se ajuste a la respuesta.
	type Confidence = 1 | 2 | 3;

	interface Props {
		id: string;
		back: string;
		locked: boolean;
		onSubmit: (knew: boolean, confidence: Confidence) => void;
	}

	let { id, back, locked, onSubmit }: Props = $props();

	let confidence = $state<Confidence | null>(null);
	let flipped = $state(false);

	function answer(knew: boolean) {
		if (confidence !== null) onSubmit(knew, confidence);
	}
</script>

<div class="flex flex-col gap-5">
	<ConfidenceBet {id} bind:value={confidence} disabled={locked || flipped} />

	{#if !flipped}
		<Button disabled={confidence === null} onclick={() => (flipped = true)}>
			{es.flashcard.flip}
		</Button>
	{:else}
		<!-- El botón que tenía el foco desaparece: pasa al dorso, que además se anuncia. -->
		<section
			class="back rounded-card border border-primary bg-surface p-5 text-lg font-semibold whitespace-pre-line"
			aria-label={es.flashcard.back}
			tabindex="-1"
			{@attach (node: HTMLElement) => node.focus()}
		>
			<MathText text={back} />
		</section>
		{#if !locked}
			<div class="grid grid-cols-2 gap-2">
				<Button variant="secondary" onclick={() => answer(false)}>{es.flashcard.didNotKnow}</Button>
				<Button onclick={() => answer(true)}>{es.flashcard.knew}</Button>
			</div>
		{/if}
	{/if}
</div>

<style>
	.back {
		animation: reveal 220ms ease-out both;
	}
	@keyframes reveal {
		from {
			opacity: 0;
			transform: rotateX(-35deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.back {
			animation: none;
		}
	}
</style>
