<script lang="ts">
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import type { MapZone } from '../application/get-territory-view.use-case';
	import { type DayOutlook, dayMessage } from './day-message';
	import { ZONE_STYLE } from './zone-style';

	// Hoja de abajo del inicio (ux.md → «2. Mapa»): el compañero, los datos del día y la acción principal.
	interface Props {
		outlook: DayOutlook;
		minutes: number;
		/** Zonas que toca la expedición de hoy; en escritorio se listan. */
		today: readonly MapZone[];
		href: string;
	}

	let { outlook, minutes, today, href }: Props = $props();

	const companion = getCompanion();

	const stats = $derived([
		{ value: outlook.toRecover, label: es.home.toRecover },
		{ value: outlook.newZones, label: es.home.newZones },
		{ value: `${minutes} min`, label: es.home.minutes }
	]);
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-col gap-4 rounded-card border border-line bg-surface p-4">
		<div class="flex items-center gap-3">
			<Companion size={52} class="shrink-0" />
			<p class="text-sm">
				<span class="block text-xs font-bold text-primary">{companion.current.name}</span>
				{dayMessage(outlook, companion.current)}
			</p>
		</div>
		<div class="grid grid-cols-3 gap-2">
			{#each stats as stat (stat.label)}
				<p class="flex flex-col rounded-field bg-surface-2 px-3 py-2">
					<span class="font-display text-xl font-extrabold">{stat.value}</span>
					<span class="text-xs text-muted">{stat.label}</span>
				</p>
			{/each}
		</div>
		<Button {href}>{es.home.explore}</Button>
	</div>

	{#if today.length}
		<section
			class="hidden flex-col gap-2 rounded-card border border-line bg-surface p-4 lg:flex"
			aria-labelledby="today-title"
		>
			<h2 id="today-title" class="text-sm font-bold">{es.home.todayTitle}</h2>
			<ul class="flex flex-col">
				{#each today as zone (zone.conceptId)}
					<li class="flex items-center justify-between gap-2 border-t border-grid py-2 text-sm">
						<span>{zone.title}</span>
						<span class="rounded-chip px-2 py-0.5 text-xs {ZONE_STYLE[zone.state].chip}">
							{es.map.state[zone.state]}
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>
