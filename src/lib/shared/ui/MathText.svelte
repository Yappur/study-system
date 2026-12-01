<script lang="ts" module>
	type Katex = typeof import('katex').default;

	// KaTeX se carga una sola vez y solo en las vistas que muestran texto (stack.md: diferido).
	let loading: Promise<Katex> | null = null;
	function loadKatex(): Promise<Katex> {
		loading ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(
			([module]) => module.default
		);
		return loading;
	}

	/** Separa el texto en tramos comunes y fórmulas entre `$...$` (territory-format.md). */
	function split(text: string): { math: boolean; value: string }[] {
		return text.split(/(\$[^$]+\$)/).flatMap((part) => {
			if (!part) return [];
			const math = part.length > 2 && part.startsWith('$') && part.endsWith('$');
			return [{ math, value: math ? part.slice(1, -1) : part }];
		});
	}
</script>

<script lang="ts">
	interface Props {
		text: string;
	}

	let { text }: Props = $props();

	const parts = $derived(split(text));
	const hasMath = $derived(parts.some((p) => p.math));

	// El texto común va como texto (escapado); solo la salida de KaTeX, que viene del contenido
	// propio y escapa lo que recibe, va como HTML.
	const render = (k: Katex, tex: string) => k.renderToString(tex, { throwOnError: false });
</script>

{#snippet plain()}{#each parts as part, i (i)}{#if part.math}<span class="font-mono"
				>{part.value}</span
			>{:else}{part.value}{/if}{/each}{/snippet}

{#if hasMath}{#await loadKatex()}{@render plain()}{:then katex}{#each parts as part, i (i)}{#if part.math}{@html render(
					katex,
					part.value
				)}{:else}{part.value}{/if}{/each}{:catch}{@render plain()}{/await}{:else}{text}{/if}
