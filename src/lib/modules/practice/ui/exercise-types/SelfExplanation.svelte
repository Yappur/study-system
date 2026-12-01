<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import MathText from '#lib/shared/ui/MathText.svelte';

	// Explicación libre (pedagogy.md, principio 6): primero se escribe sin ver la checklist, así
	// la lista no dicta la respuesta; después se autoevalúa ítem por ítem. El texto no se guarda.
	interface Props {
		id: string;
		checklist: readonly string[];
		locked: boolean;
		onSubmit: (checkedItems: number) => void;
	}

	let { id, checklist, locked, onSubmit }: Props = $props();

	let text = $state('');
	let checking = $state(false);
	let checked = $state<boolean[]>([]);

	function startChecking() {
		checked = checklist.map(() => false);
		checking = true;
	}
</script>

<div class="flex flex-col gap-3">
	<label for="explain-{id}" class="text-sm text-muted">{es.selfExplanation.write}</label>
	<textarea
		id="explain-{id}"
		class="min-h-32 rounded-field border border-line bg-surface p-3 text-text focus-visible:outline-2 focus-visible:outline-primary"
		bind:value={text}
		readonly={checking}
	></textarea>

	{#if !checking}
		<Button onclick={startChecking} disabled={text.trim().length === 0}>{es.session.next}</Button>
	{:else}
		<fieldset class="flex flex-col gap-2" disabled={locked}>
			<legend class="mb-2 text-sm text-muted">{es.selfExplanation.check}</legend>
			{#each checklist as item, index (index)}
				<!-- biome-ignore lint/a11y/noLabelWithoutControl: el texto llega por MathText, que Biome no ve. -->
				<label
					class="flex min-h-12 items-start gap-3 rounded-field border border-line bg-surface px-4 py-3"
				>
					<input class="mt-1 accent-primary" type="checkbox" bind:checked={checked[index]} />
					<span><MathText text={item} /></span>
				</label>
			{/each}
		</fieldset>
		{#if !locked}
			<Button onclick={() => onSubmit(checked.filter(Boolean).length)}>
				{es.selfExplanation.submit}
			</Button>
		{/if}
	{/if}
</div>
