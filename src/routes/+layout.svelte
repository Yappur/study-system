<script lang="ts">
	import '#lib/shared/styles/app.css';
	import { Map as MapIcon } from '@lucide/svelte';
	import { es } from '#lib/shared/i18n/es';
	import Lupi from '#lib/shared/ui/Lupi.svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Solo hay una sección (el mapa): en móvil no hace falta barra de navegación. En escritorio
	// la barra va arriba (ux.md → «Responsive»). Progreso y Perfil llegan cuando tengan contenido.
	const inSession = $derived(page.url.pathname.startsWith('/study'));
</script>

{#if !inSession}
	<nav class="hidden border-b border-line lg:block" aria-label="Principal">
		<div class="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
			<a href="/" class="flex items-center gap-2 font-display text-lg font-extrabold">
				<Lupi size={32} />
				{es.app.name}
			</a>
			<a
				href="/"
				class="inline-flex min-h-11 items-center gap-2 rounded-chip bg-surface-2 px-4 text-sm font-semibold"
				aria-current={page.url.pathname === '/' ? 'page' : undefined}
			>
				<MapIcon size={16} aria-hidden="true" />Mapa
			</a>
		</div>
	</nav>
{/if}

<main class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 lg:px-6 lg:py-8">
	{@render children()}
</main>
