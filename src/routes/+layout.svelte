<script lang="ts">
	import '#lib/shared/styles/app.css';
	import { Map as MapIcon, UserRound } from '@lucide/svelte';
	import { getApp } from '#lib/composition/browser';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import {
		COMPANION_PREFERENCE,
		COMPANIONS,
		type CompanionId,
		DEFAULT_COMPANION,
		isCompanionId
	} from '#lib/shared/companion/catalog';
	import { setCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// En móvil no hay barra: Perfil se abre desde el inicio. En escritorio la barra va arriba
	// (ux.md → «Responsive»).
	const inSession = $derived(page.url.pathname.startsWith('/study'));

	// El compañero elegido es una preferencia local (tabla meta, no el diario: ADR 0006). Se lee
	// antes de mostrar la página para que no aparezca uno y enseguida otro.
	let chosen = $state<CompanionId>(DEFAULT_COMPANION);
	setCompanion({
		get current() {
			return COMPANIONS[chosen];
		},
		async choose(id) {
			chosen = id;
			const app = await getApp();
			await app.progress.preferences.set(COMPANION_PREFERENCE, id);
		}
	});
	const ready = getApp()
		.then((app) => app.progress.preferences.get(COMPANION_PREFERENCE))
		.then((saved) => {
			if (isCompanionId(saved)) chosen = saved;
		})
		.catch(() => {});
</script>

{#if !inSession}
	<nav class="hidden border-b border-line lg:block" aria-label="Principal">
		<div class="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
			<a href="/" class="flex items-center gap-2 font-display text-lg font-extrabold">
				<Companion size={32} />
				{es.app.name}
			</a>
			<a
				href="/"
				class="inline-flex min-h-11 items-center gap-2 rounded-chip bg-surface-2 px-4 text-sm font-semibold"
				aria-current={page.url.pathname === '/' ? 'page' : undefined}
			>
				<MapIcon size={16} aria-hidden="true" />Mapa
			</a>
			<a
				href="/profile"
				class="inline-flex min-h-11 items-center gap-2 rounded-chip bg-surface-2 px-4 text-sm font-semibold"
				aria-current={page.url.pathname === '/profile' ? 'page' : undefined}
			>
				<UserRound size={16} aria-hidden="true" />Perfil
			</a>
		</div>
	</nav>
{/if}

<main class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 lg:px-6 lg:py-8">
	{#await ready then}
		{@render children()}
	{/await}
</main>
