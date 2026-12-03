<script lang="ts">
	import '#lib/shared/styles/app.css';
	import { fade } from 'svelte/transition';
	import { getApp } from '#lib/composition/browser';
	import {
		COMPANION_PREFERENCE,
		COMPANIONS,
		type CompanionId,
		DEFAULT_COMPANION,
		isCompanionId
	} from '#lib/shared/companion/catalog';
	import { setCompanion } from '#lib/shared/companion/companion-context';
	import AppNav from '#lib/shared/ui/AppNav.svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// La barra no aparece dentro de una expedición ni del diagnóstico: ahí solo se responde.
	const inSession = $derived(
		page.url.pathname.startsWith('/study') || page.url.pathname.startsWith('/diagnostic')
	);

	// El fundido entre pantallas es lo único que se anima al navegar. Con movimiento reducido
	// no hay transición (las de Svelte no leen la media query solas).
	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
	<AppNav pathname={page.url.pathname} />
{/if}

<main
	class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 lg:px-6 lg:py-8 {inSession
		? ''
		: 'pb-24 lg:pb-8'}"
>
	{#await ready then}
		{#key page.url.pathname}
			<div class="contents" in:fade={{ duration: reducedMotion ? 0 : 200 }}>
				{@render children()}
			</div>
		{/key}
	{/await}
</main>
