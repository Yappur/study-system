<script lang="ts">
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
		<label
			class="flex min-h-11 cursor-pointer items-center gap-3 rounded-card border border-line bg-card px-4 py-2 has-checked:border-accent has-checked:bg-accent-soft"
		>
			<input type="radio" name="option-{exercise.id}" value={option.id} bind:group={value} />
			<span>{option.text}</span>
		</label>
	{/each}
</fieldset>
