<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import { DEFAULT_SESSION_MINUTES, SESSION_DURATIONS } from '../domain/session-plan';

	interface Props {
		onStart: (minutes: number) => void;
	}

	let { onStart }: Props = $props();

	let minutes = $state<number>(DEFAULT_SESSION_MINUTES);
</script>

<form
	class="flex flex-col gap-4"
	onsubmit={(event) => {
		event.preventDefault();
		onStart(minutes);
	}}
>
	<fieldset class="flex flex-col gap-2">
		<legend class="mb-2 text-lg font-semibold">{es.session.chooseDuration}</legend>
		<div class="grid grid-cols-3 gap-2">
			{#each SESSION_DURATIONS as option (option)}
				<label
					class="flex min-h-11 cursor-pointer items-center justify-center rounded-card border border-line bg-card px-3 py-2 has-checked:border-accent has-checked:bg-accent-soft"
				>
					<input class="sr-only" type="radio" name="minutes" value={option} bind:group={minutes} />
					{es.session.minutes(option)}
				</label>
			{/each}
		</div>
	</fieldset>
	<Button type="submit">{es.session.start}</Button>
</form>
