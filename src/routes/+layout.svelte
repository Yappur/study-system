<script lang="ts">
	import '#lib/shared/styles/app.css';
	import { es } from '#lib/shared/i18n/es';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<main class="mx-auto flex max-w-xl flex-col gap-4 p-4">
	<nav><a class="text-sm text-accent" href="/">{es.app.name}</a></nav>
	{@render children()}
</main>
