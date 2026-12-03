<script lang="ts">
	import MathText from '#lib/shared/ui/MathText.svelte';
	import type { SingleChoiceExercise } from '../../domain/exercise';

	interface Props {
		exercise: SingleChoiceExercise;
		value: string | null;
		disabled: boolean;
	}

	let { exercise, value = $bindable(), disabled }: Props = $props();
</script>

<fieldset class="flex flex-col gap-2" {disabled}>
	<legend class="sr-only">{exercise.prompt}</legend>
	{#each exercise.options as option (option.id)}
		<!-- biome-ignore lint/a11y/noLabelWithoutControl: el texto llega por MathText, que Biome no ve. -->
		<label
			class="flex min-h-12 cursor-pointer items-center gap-3 rounded-field border border-line bg-surface px-4 py-3 has-checked:border-progress has-checked:bg-progress/15 has-focus-visible:outline-2 has-focus-visible:outline-text"
		>
			<input
				class="size-4 accent-progress"
				type="radio"
				name="option-{exercise.id}"
				value={option.id}
				bind:group={value}
			/>
			<span><MathText text={option.text} /></span>
		</label>
	{/each}
</fieldset>
