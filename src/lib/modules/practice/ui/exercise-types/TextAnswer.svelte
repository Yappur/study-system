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

<div class="flex flex-col gap-2">
	<label for="answer-{id}" class="text-sm font-semibold text-muted">{es.exercise.answerLabel}</label>
	<div
		class="flex min-h-14 items-center gap-2 rounded-field border border-line bg-surface px-4 focus-within:border-progress"
	>
		<input
			id="answer-{id}"
			class="w-full bg-transparent py-3 text-lg text-text outline-none placeholder:text-muted/70"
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
