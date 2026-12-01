<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import type { CheckResult } from '../domain/answer';
	import { correctAnswerText } from '../domain/correct-answer';
	import type { PracticeItem } from '../domain/exercise';

	interface Props {
		item: PracticeItem;
		check: CheckResult;
		/** Error con confianza 3: se destaca para que el feedback pegue más fuerte. */
		mirage: boolean;
	}

	let { item, check, mirage }: Props = $props();

	const answer = $derived(check.correct ? null : correctAnswerText(item));
</script>

<div role="status" class="flex flex-col gap-2">
	{#if check.correct}
		<Card tone="success"><p class="font-medium">{es.feedback.correct}</p></Card>
	{:else}
		{#if mirage}
			<Card tone="warn">
				<p class="font-semibold">⚠ {es.feedback.mirageTitle}</p>
				<p>{es.feedback.mirage}</p>
			</Card>
		{/if}
		<Card tone="danger">
			<p class="font-medium">{es.feedback.incorrect}</p>
			{#if check.feedback.kind === 'misconception'}
				<p class="mt-1">{check.feedback.misconception.correction}</p>
			{/if}
			{#if answer}
				<p class="mt-1">{es.feedback.correctAnswer(answer)}</p>
			{/if}
		</Card>
	{/if}
</div>
