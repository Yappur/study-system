<script lang="ts">
	import { Map as MapIcon, UserRound } from '@lucide/svelte';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { es } from '#lib/shared/i18n/es';

	// Navegación principal: barra arriba en escritorio y barra abajo en móvil, con el pulgar a
	// mano (ux.md → «Responsive»). Dos destinos: las islas y el perfil.
	interface Props {
		pathname: string;
	}

	let { pathname }: Props = $props();

	const items = [
		{ href: '/', label: 'Islas', icon: MapIcon },
		{ href: '/profile', label: 'Perfil', icon: UserRound }
	];
	const isCurrent = (href: string) =>
		href === '/' ? pathname === '/' || pathname.startsWith('/island') : pathname.startsWith(href);
</script>

<nav class="hidden border-b border-line bg-surface/60 lg:block" aria-label="Principal">
	<div class="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
		<a href="/" class="flex items-center gap-2 font-display text-lg font-extrabold">
			<Companion size={32} />
			{es.app.name}
		</a>
		{#each items as item (item.href)}
			<a
				href={item.href}
				class="inline-flex min-h-11 items-center gap-2 rounded-chip px-4 text-sm font-bold transition {isCurrent(
					item.href
				)
					? 'bg-text/12 text-text'
					: 'text-muted hover:text-text'}"
				aria-current={isCurrent(item.href) ? 'page' : undefined}
			>
				<item.icon size={16} aria-hidden="true" />{item.label}
			</a>
		{/each}
	</div>
</nav>

<nav
	class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] lg:hidden"
	aria-label="Principal"
>
	<div class="mx-auto flex max-w-md">
		{#each items as item (item.href)}
			<a
				href={item.href}
				class="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-bold transition active:scale-95 {isCurrent(
					item.href
				)
					? 'text-primary'
					: 'text-muted'}"
				aria-current={isCurrent(item.href) ? 'page' : undefined}
			>
				<item.icon size={22} aria-hidden="true" />{item.label}
			</a>
		{/each}
	</div>
</nav>
