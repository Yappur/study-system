<script lang="ts">
	import type { Snippet } from 'svelte';

	// Etiqueta corta de estado: una por tono de terreno (ux.md → «Tokens de diseño»).
	interface Props {
		tone?: 'neutral' | 'progress' | 'leaf' | 'violet' | 'sun' | 'sand';
		children: Snippet;
		class?: string;
	}

	let { tone = 'neutral', children, class: extra = '' }: Props = $props();

	const tones = {
		neutral: 'bg-text/10 text-text-soft',
		progress: 'bg-progress/20 text-progress',
		leaf: 'bg-leaf/20 text-leaf',
		violet: 'bg-violet/25 text-violet',
		sun: 'bg-sun text-sun-ink',
		sand: 'bg-sand/20 text-sand'
	};
</script>

<span
	class="inline-flex h-7 items-center gap-1.5 rounded-chip px-3 text-xs font-bold {tones[tone]} {extra}"
>
	{@render children()}
</span>
