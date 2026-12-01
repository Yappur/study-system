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
	<legend class="mb-1 font-medium">{es.confidence.question}</legend>
	<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
		{#each levels as level (level)}
			<label
				class="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-card border border-line bg-card px-3 py-2 text-center has-checked:border-accent has-checked:bg-accent-soft"
			>
				<input class="sr-only" type="radio" name="confidence-{id}" value={level} bind:group={value} />
				<span>{es.confidence.labels[level]}</span>
			</label>
		{/each}
	</div>
</fieldset>
