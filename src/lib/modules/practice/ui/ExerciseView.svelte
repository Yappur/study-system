<script lang="ts">
	import type { Snippet } from 'svelte';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import type { Answer } from '../domain/answer';
	import type { PracticeItem } from '../domain/exercise';
	import { startingOrder } from '../domain/starting-order';
	import ConfidenceBet from './ConfidenceBet.svelte';
	import Ordering from './exercise-types/Ordering.svelte';
	import SelfExplanation from './exercise-types/SelfExplanation.svelte';
	import SingleChoice from './exercise-types/SingleChoice.svelte';
	import TextAnswer from './exercise-types/TextAnswer.svelte';
	import HintButton from './HintButton.svelte';

	type Confidence = 1 | 2 | 3;

	// Presenta un ejercicio y entrega la respuesta. No corrige: eso lo hace quien la recibe con
	// checkAnswer. Se monta de nuevo para cada ejercicio (bloque {#key} en el padre).
	interface Props {
		item: PracticeItem;
		/** Ya se respondió: los controles quedan como estaban, solo para leer. */
		locked: boolean;
		onAnswer: (input: { answer: Answer; confidence: Confidence; hintsUsed: number }) => void;
		onSelfCheck: (checkedItems: number) => void;
		/** Algo extra junto a las pistas, por ejemplo «Seguir con tu IA». */
		aside?: Snippet;
	}

	let { item, locked, onAnswer, onSelfCheck, aside }: Props = $props();

	const exercise = $derived(item.exercise);
	const prompt = $derived(item.variant?.prompt ?? item.exercise.prompt);

	let choice = $state<string | null>(null);
	let text = $state('');
	// Derivado y escribible (Svelte ≥ 5.25): arranca en el orden inicial del ejercicio y el
	// usuario lo reordena; si cambiara el ejercicio, volvería a su orden inicial.
	let order = $derived(exercise.type === 'ordering' ? startingOrder(exercise) : []);
	let confidence = $state<Confidence | null>(null);
	let hintsUsed = $state(0);

	const answer = $derived.by((): Answer | null => {
		switch (exercise.type) {
			case 'single_choice':
				return choice ? { type: 'single_choice', optionId: choice } : null;
			case 'numeric':
				return text.trim() ? { type: 'numeric', value: text } : null;
			case 'short_text':
				return text.trim() ? { type: 'short_text', text } : null;
			case 'ordering':
				return { type: 'ordering', order };
			case 'explain':
				return null;
		}
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (answer && confidence !== null) onAnswer({ answer, confidence, hintsUsed });
	}
</script>

<article class="flex flex-col gap-4" data-exercise-type={exercise.type}>
	<h2 class="text-lg font-semibold whitespace-pre-line">{prompt}</h2>

	{#if exercise.type === 'explain'}
		<SelfExplanation
			id={exercise.id}
			checklist={item.checklist ?? []}
			{locked}
			onSubmit={onSelfCheck}
		/>
		{@render aside?.()}
	{:else}
		<form class="flex flex-col gap-4" onsubmit={submit}>
			{#if exercise.type === 'single_choice'}
				<SingleChoice {exercise} bind:value={choice} disabled={locked} />
			{:else if exercise.type === 'numeric'}
				<TextAnswer id={exercise.id} bind:value={text} disabled={locked} numeric unit={exercise.unit} />
			{:else if exercise.type === 'short_text'}
				<TextAnswer id={exercise.id} bind:value={text} disabled={locked} />
			{:else if exercise.type === 'ordering'}
				<Ordering {exercise} bind:order disabled={locked} />
			{/if}

			<div class="flex flex-col gap-2">
				<HintButton {item} bind:hintsUsed disabled={locked} />
				{@render aside?.()}
			</div>

			<ConfidenceBet id={exercise.id} bind:value={confidence} disabled={locked} />

			{#if !locked}
				<Button type="submit" disabled={!answer || confidence === null}>{es.exercise.answer}</Button>
			{/if}
		</form>
	{/if}
</article>
