<script lang="ts">
	import { CircleCheck, TriangleAlert } from '@lucide/svelte';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import MathText from '#lib/shared/ui/MathText.svelte';
	import type { Answer, CheckResult } from '../domain/answer';
	import { correctAnswerText, givenAnswerText } from '../domain/correct-answer';
	import type { PracticeItem } from '../domain/exercise';

	// Pantalla de respuesta (ux.md → «4. Respuesta»): acierto, error o espejismo.
	interface Props {
		item: PracticeItem;
		check: CheckResult;
		/** Lo que respondió el usuario, para mostrarlo tachado si falló. */
		given?: Answer | undefined;
		/** Error con «Estoy seguro»: se destaca para que el feedback pegue más fuerte. */
		mirage: boolean;
	}

	let { item, check, given, mirage }: Props = $props();

	const companion = getCompanion();

	const correct = $derived(check.correct ? null : correctAnswerText(item));
	const yours = $derived(given && !check.correct ? givenAnswerText(item, given) : null);
	const misconception = $derived(
		check.feedback.kind === 'misconception' ? check.feedback.misconception : null
	);
</script>

<div role="status" class="flex flex-col gap-4">
	{#if check.correct}
		<div class="flex items-center gap-3 rounded-card border border-leaf/60 bg-leaf/15 p-4">
			<Companion size={64} class="pop shrink-0" />
			<p class="flex flex-1 items-center gap-2 font-display text-2xl font-extrabold">
				<CircleCheck size={26} class="shrink-0 text-leaf" aria-hidden="true" />{es.feedback.correct}
			</p>
		</div>
	{:else}
		<div
			class="flex flex-col gap-4 rounded-card border p-5 {mirage
				? 'border-mirage bg-mirage/10'
				: 'border-line bg-surface'}"
		>
			{#if mirage}
				<p class="inline-flex items-center gap-1.5 text-xs font-bold text-mirage">
					<TriangleAlert size={14} aria-hidden="true" />{es.feedback.mirageTitle}
				</p>
			{/if}
			<p class="font-display text-2xl leading-tight font-extrabold">
				{mirage ? es.feedback.mirage : es.feedback.incorrect}
			</p>
			{#if yours || correct}
				<div class="grid grid-cols-2 gap-2">
					{#if yours}
						<div class="rounded-field bg-surface-2 p-3">
							<p class="text-xs text-muted">Tu respuesta</p>
							<p class="text-lg font-semibold text-muted line-through"><MathText text={yours} /></p>
						</div>
					{/if}
					{#if correct}
						<div class="rounded-field border border-leaf p-3 {yours ? '' : 'col-span-2'}">
							<p class="text-xs text-muted">Correcta</p>
							<p class="text-lg font-semibold text-leaf"><MathText text={correct} /></p>
						</div>
					{/if}
				</div>
			{/if}
		</div>

		{#if misconception}
			<div class="rounded-card border border-line bg-surface p-5">
				<p class="font-display text-lg font-bold"><MathText text={misconception.description} /></p>
				<p class="mt-2 text-text-soft"><MathText text={misconception.correction} /></p>
			</div>
		{/if}

		{#if mirage}
			<div class="flex items-center gap-3">
				<Companion size={56} mood="sad" class="shrink-0" />
				<p class="text-sm text-text-soft">{companion.current.lines.mirage}</p>
			</div>
		{/if}
	{/if}
</div>

<style>
	/* La mascota aparece con un salto chico al acertar; con movimiento reducido no se anima. */
	:global(.pop) {
		animation: pop 420ms cubic-bezier(0.2, 1.4, 0.4, 1) both;
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.6) translateY(8px);
		}
	}
</style>
