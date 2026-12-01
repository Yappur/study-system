<script lang="ts">
	import { es } from '#lib/shared/i18n/es';

	// La confianza se elige con frases, nunca con números (pedagogy.md, principio 5).
	type Confidence = 1 | 2 | 3;

	interface Props {
		id: string;
		value: Confidence | null;
		disabled: boolean;
	}

	let { id, value = $bindable(), disabled }: Props = $props();

	const levels: Confidence[] = [1, 2, 3];
</script>

<fieldset class="flex flex-col gap-2" {disabled}>
	<legend class="mb-2 text-sm font-semibold text-muted">{es.confidence.question}</legend>
	<div class="grid grid-cols-3 gap-2">
		{#each levels as level (level)}
			<label
				class="flex min-h-12 cursor-pointer items-center justify-center rounded-field border border-line bg-surface-2 px-2 py-2 text-center text-sm font-semibold has-checked:border-text has-checked:bg-text has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-primary"
			>
				<input class="sr-only" type="radio" name="confidence-{id}" value={level} bind:group={value} />
				<span>{es.confidence.labels[level]}</span>
			</label>
		{/each}
	</div>
</fieldset>
