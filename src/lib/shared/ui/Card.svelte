<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		tone?: 'plain' | 'progress' | 'mirage' | 'primary';
		children: Snippet;
		class?: string;
	}

	let { tone = 'plain', children, class: extra = '' }: Props = $props();

	const tones = {
		plain: 'border-line bg-surface',
		progress: 'border-progress bg-progress-fill/40',
		mirage: 'border-mirage bg-mirage/10',
		primary: 'border-primary bg-primary/10'
	};
</script>

<div class="rounded-card border p-4 {tones[tone]} {extra}">
	{@render children()}
</div>
