<script lang="ts">
	import { Lightbulb } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import MathText from '#lib/shared/ui/MathText.svelte';
	import type { Answer } from '../domain/answer';
	import type { PracticeItem } from '../domain/exercise';
	import { getNextHint } from '../domain/hint-ladder';
	import { startingOrder } from '../domain/starting-order';
	import ConfidenceBet from './ConfidenceBet.svelte';
	import Flashcard from './exercise-types/Flashcard.svelte';
	import Ordering from './exercise-types/Ordering.svelte';
	import SelfExplanation from './exercise-types/SelfExplanation.svelte';
	import SingleChoice from './exercise-types/SingleChoice.svelte';
	import TextAnswer from './exercise-types/TextAnswer.svelte';

	type Confidence = 1 | 2 | 3;

	// Presenta un ejercicio y entrega la respuesta. No corrige: eso lo hace quien la recibe con
	// checkAnswer. Se monta de nuevo para cada ejercicio (bloque {#key} en el padre).
	interface Props {
		item: PracticeItem;
		/** Ya se respondió: los controles quedan como estaban, solo para leer. */
		locked: boolean;
		onAnswer: (input: { answer: Answer; confidence: Confidence; hintsUsed: number }) => void;
		onSelfCheck: (checkedItems: number) => void;
		/** Algo que va entre el enunciado y la respuesta, por ejemplo el aviso del sondeo. */
		notice?: Snippet;
		/** El diagnóstico mide lo que ya se sabe: ahí no se ofrecen pistas. */
		hintsAllowed?: boolean;
	}

	let { item, locked, onAnswer, onSelfCheck, notice, hintsAllowed = true }: Props = $props();

	const exercise = $derived(item.exercise);
	const prompt = $derived(item.variant?.prompt ?? item.exercise.prompt);

	let choice = $state<string | null>(null);
	let text = $state('');
	// Derivado y escribible (Svelte ≥ 5.25): arranca en el orden inicial del ejercicio y el
	// usuario lo reordena; si cambiara el ejercicio, volvería a su orden inicial.
	let order = $derived(exercise.type === 'ordering' ? startingOrder(exercise) : []);
	let confidence = $state<Confidence | null>(null);
	let hintsUsed = $state(0);

	const hints = $derived(
		Array.from({ length: hintsUsed }, (_, i) => getNextHint(item, i)).filter(
			(hint): hint is string => hint !== null
		)
	);
	const moreHints = $derived(hintsAllowed && getNextHint(item, hintsUsed) !== null);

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
			// Estos dos se entregan desde su propio componente.
			case 'explain':
			case 'flashcard':
				return null;
		}
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (answer && confidence !== null) onAnswer({ answer, confidence, hintsUsed });
	}
</script>

<article class="flex flex-col gap-4" data-exercise-type={exercise.type}>
	<div class="rounded-card border border-line bg-surface p-5">
		<h2 class="font-display text-xl leading-snug font-bold whitespace-pre-line">
			<MathText text={prompt} />
		</h2>
	</div>

	{@render notice?.()}

	{#if exercise.type === 'explain'}
		<SelfExplanation
			id={exercise.id}
			checklist={item.checklist ?? []}
			{locked}
			onSubmit={onSelfCheck}
		/>
	{:else if exercise.type === 'flashcard'}
		<Flashcard
			id={exercise.id}
			back={exercise.back}
			{locked}
			onSubmit={(knew, bet) =>
				onAnswer({ answer: { type: 'flashcard', knew }, confidence: bet, hintsUsed: 0 })}
		/>
	{:else}
		<form class="flex flex-col gap-5" onsubmit={submit}>
			{#if exercise.type === 'single_choice'}
				<SingleChoice {exercise} bind:value={choice} disabled={locked} />
			{:else if exercise.type === 'numeric'}
				<TextAnswer id={exercise.id} bind:value={text} disabled={locked} numeric unit={exercise.unit} />
			{:else if exercise.type === 'short_text'}
				<TextAnswer id={exercise.id} bind:value={text} disabled={locked} />
			{:else if exercise.type === 'ordering'}
				<Ordering {exercise} bind:order disabled={locked} />
			{/if}

			{#if hints.length > 0}
				<ul class="flex flex-col gap-2" aria-live="polite">
					{#each hints as hint, index (index)}
						<li
							class="flex gap-2 rounded-field border border-sun/50 bg-sun/10 px-4 py-3 text-sm text-text-soft"
						>
							<Lightbulb size={18} class="mt-0.5 shrink-0 text-sun" aria-hidden="true" />
							<span><MathText text={hint} /></span>
						</li>
					{/each}
				</ul>
			{/if}

			<ConfidenceBet id={exercise.id} bind:value={confidence} disabled={locked} />

			{#if !locked}
				<div class="flex flex-col gap-2">
					{#if moreHints}
						<Button variant="ghost" onclick={() => hintsUsed++}>
							<Lightbulb size={18} aria-hidden="true" />{es.exercise.hint}
						</Button>
					{:else if hintsUsed > 0}
						<p class="text-center text-sm text-muted">{es.exercise.noMoreHints}</p>
					{/if}
					<Button type="submit" disabled={!answer || confidence === null}>{es.exercise.answer}</Button>
				</div>
			{/if}
		</form>
	{/if}
</article>
