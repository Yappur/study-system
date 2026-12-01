<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		variant?: 'primary' | 'secondary' | 'ghost';
		children: Snippet;
	}

	let { variant = 'primary', type = 'button', children, class: extra = '', ...rest }: Props = $props();

	const styles = {
		primary: 'bg-accent text-white hover:opacity-90',
		secondary: 'border border-line bg-card text-ink hover:bg-accent-soft',
		ghost: 'text-accent hover:bg-accent-soft'
	};
</script>

<button
	{type}
	class="inline-flex min-h-11 items-center justify-center gap-2 rounded-card px-4 py-2 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 {styles[
		variant
	]} {extra}"
	{...rest}
>
	{@render children()}
</button>
