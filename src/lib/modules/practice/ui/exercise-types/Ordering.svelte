<script lang="ts">
	import { ArrowDown, ArrowUp } from '@lucide/svelte';
	import MathText from '#lib/shared/ui/MathText.svelte';
	import type { OrderingExercise } from '../../domain/exercise';

	// Botones para subir y bajar en lugar de arrastrar: funciona con teclado y lector de pantalla.
	interface Props {
		exercise: OrderingExercise;
		order: string[];
		disabled: boolean;
	}

	let { exercise, order = $bindable(), disabled }: Props = $props();

	const textOf = $derived(new Map(exercise.items.map((item) => [item.id, item.text])));

	function move(index: number, delta: -1 | 1) {
		const next = [...order];
		const target = index + delta;
		[next[index], next[target]] = [next[target] as string, next[index] as string];
		order = next;
	}
</script>

<ol class="flex flex-col gap-2">
	{#each order as id, index (id)}
		{@const text = textOf.get(id) ?? id}
		<li class="flex min-h-12 items-center gap-2 rounded-field border border-line bg-surface px-4 py-2">
			<span class="w-6 text-muted">{index + 1}.</span>
			<span class="flex-1"><MathText {text} /></span>
			<button
				type="button"
				class="grid size-11 place-items-center rounded-field text-primary hover:bg-surface-2 disabled:opacity-30"
				aria-label="Subir «{text}»"
				disabled={disabled || index === 0}
				onclick={() => move(index, -1)}
			>
				<ArrowUp size={18} />
			</button>
			<button
				type="button"
				class="grid size-11 place-items-center rounded-field text-primary hover:bg-surface-2 disabled:opacity-30"
				aria-label="Bajar «{text}»"
				disabled={disabled || index === order.length - 1}
				onclick={() => move(index, 1)}
			>
				<ArrowDown size={18} />
			</button>
		</li>
	{/each}
</ol>
