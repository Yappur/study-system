<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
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
		<li class="flex min-h-11 items-center gap-2 rounded-card border border-line bg-card px-4 py-2">
			<span class="w-6 text-muted">{index + 1}.</span>
			<span class="flex-1">{text}</span>
			<button
				type="button"
				class="min-h-11 min-w-11 rounded-card text-accent hover:bg-accent-soft disabled:opacity-30"
				aria-label={es.exercise.moveUp(text)}
				disabled={disabled || index === 0}
				onclick={() => move(index, -1)}>↑</button
			>
			<button
				type="button"
				class="min-h-11 min-w-11 rounded-card text-accent hover:bg-accent-soft disabled:opacity-30"
				aria-label={es.exercise.moveDown(text)}
				disabled={disabled || index === order.length - 1}
				onclick={() => move(index, 1)}>↓</button
			>
		</li>
	{/each}
</ol>
