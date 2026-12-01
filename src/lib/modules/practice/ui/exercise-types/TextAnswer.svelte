<script lang="ts">
	import { es } from '#lib/shared/i18n/es';

	// Sirve a numeric y short_text: la diferencia está en el teclado y en cómo se corrige,
	// y la corrección es del dominio.
	interface Props {
		id: string;
		value: string;
		disabled: boolean;
		numeric?: boolean;
		unit?: string | undefined;
	}

	let { id, value = $bindable(), disabled, numeric = false, unit }: Props = $props();
</script>

<div class="flex flex-col gap-1">
	<label for="answer-{id}" class="text-sm text-muted">{es.exercise.answerLabel}</label>
	<div class="flex items-center gap-2">
		<input
			id="answer-{id}"
			class="min-h-11 w-full rounded-card border border-line bg-card px-4 py-2 focus-visible:outline-2 focus-visible:outline-accent"
			type="text"
			inputmode={numeric ? 'decimal' : 'text'}
			autocomplete="off"
			placeholder={numeric ? es.exercise.numericPlaceholder : ''}
			bind:value
			{disabled}
		/>
		{#if unit}<span class="text-muted">{unit}</span>{/if}
	</div>
</div>
