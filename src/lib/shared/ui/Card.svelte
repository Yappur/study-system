<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		tone?: 'plain' | 'success' | 'danger' | 'warn' | 'accent';
		children: Snippet;
		class?: string;
	}

	let { tone = 'plain', children, class: extra = '' }: Props = $props();

	const tones = {
		plain: 'border-line bg-card',
		success: 'border-success bg-success-soft',
		danger: 'border-danger bg-danger-soft',
		warn: 'border-warn bg-warn-soft',
		accent: 'border-accent bg-accent-soft'
	};
</script>

<div class="rounded-card border p-4 {tones[tone]} {extra}">
	{@render children()}
</div>
