<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		/** `primary` es la única acción principal de la pantalla (ux.md, principio 1). */
		variant?: 'primary' | 'secondary' | 'ghost';
		/** Con `href` se dibuja como enlace: navegar no es lo mismo que actuar. */
		href?: string;
		children: Snippet;
	}

	let {
		variant = 'primary',
		type = 'button',
		href,
		children,
		class: extra = '',
		...rest
	}: Props = $props();

	const styles = {
		// Solo el botón principal tiene relieve (4 px): se hunde al apretarlo.
		primary:
			'min-h-14 w-full bg-primary text-[17px] font-bold text-primary-ink shadow-[0_4px_0_var(--color-primary-depth)] hover:bg-primary-soft active:translate-y-0.5 active:shadow-[0_2px_0_var(--color-primary-depth)]',
		secondary: 'min-h-11 border border-line bg-surface-2 font-semibold text-text hover:border-muted',
		ghost: 'min-h-11 font-semibold text-muted hover:text-text'
	};
	const base =
		'inline-flex items-center justify-center gap-2 rounded-field px-4 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text disabled:cursor-not-allowed disabled:opacity-50';
</script>

{#if href}
	<a {href} class="{base} {styles[variant]} {extra}">{@render children()}</a>
{:else}
	<button {type} class="{base} {styles[variant]} {extra}" {...rest}>
		{@render children()}
	</button>
{/if}
