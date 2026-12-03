<script lang="ts">
	import { ArrowLeft } from '@lucide/svelte';
	import {
		ExpeditionPanel,
		StreakBadge,
		TerritoryExplorer,
		type TerritoryView
	} from '#lib/modules/motivation';
	import { DiagnosticOffer, type SessionPlan } from '#lib/modules/study';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import ProgressBar from '#lib/shared/ui/ProgressBar.svelte';
	import Skeleton from '#lib/shared/ui/Skeleton.svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Home = Awaited<PageProps['data']['home']>;
	// Se guarda lo último cargado: al recargar datos (invalidateAll) se sigue viendo la pantalla
	// anterior y el skeleton aparece solo en la primera carga.
	let home = $state<{ value: Home } | null>(null);
	$effect(() => {
		let live = true;
		data.home.then((value) => {
			if (!live) return;
			home = { value };
			// Sin isla elegida no hay mapa que mostrar: se vuelve al archipiélago.
			if (value?.kind === 'none') goto('/', { replaceState: true });
		});
		return () => {
			live = false;
		};
	});

	/** Qué trae la expedición de hoy, según el plan que arma study (motivation no lo conoce). */
	function outlook(view: TerritoryView, plan: SessionPlan | null) {
		const zoneOf = new Map(view.zones.flatMap((z) => z.objectives.map((o) => [o, z] as const)));
		const steps = plan?.steps ?? [];
		const zonesOf = (phases: string[]) =>
			new Set(steps.filter((s) => phases.includes(s.phase)).map((s) => zoneOf.get(s.objectiveId)));
		const today = [...new Set(steps.map((s) => zoneOf.get(s.objectiveId)))].filter(
			(z) => z !== undefined
		);
		return {
			outlook: {
				eroding: view.count.eroding,
				toRecover: steps.filter((s) => s.phase === 'claim').length,
				newZones: [...zonesOf(['probe', 'learn'])].filter((z) => z && z.state !== 'conquered')
					.length
			},
			minutes: plan?.minutes ?? 0,
			today
		};
	}
</script>

<svelte:head>
	<title>{es.app.name}</title>
</svelte:head>

{#if !home}
	<div class="grid gap-5 lg:grid-cols-[1fr_360px]">
		<div class="flex flex-col gap-4">
			<Skeleton loading label="Cargando tu isla" class="h-24 rounded-card bg-surface" />
			<Skeleton loading class="aspect-[4/3] rounded-card bg-surface" />
		</div>
		<Skeleton loading class="h-64 rounded-card bg-surface" />
	</div>
{:else if !home.value}
	<Card tone="mirage"><p>{es.app.storageUnavailable}</p></Card>
{:else if home.value.kind === 'map'}
	{#if !home.value.view.ok}
		<Card tone="mirage">
			<p>{home.value.view.error === 'not-found' ? es.app.noTerritory : es.app.contentUnavailable}</p>
		</Card>
	{:else}
		{@const map = home.value}
		{@const view = home.value.view.value}
		{@const done = view.count.conquered + view.count.eroding}
		{@const day = outlook(view, map.plan)}
		{@const fresh = view.zones.every((z) => z.state === 'fog' || z.state === 'open')}
		<div class="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
			<div class="flex flex-col gap-4">
				<header class="flex items-start justify-between gap-3">
					<div class="flex flex-col gap-2">
						<a href="/" class="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted">
							<ArrowLeft size={16} aria-hidden="true" />Archipiélago
						</a>
						<h1 class="text-3xl leading-tight font-bold">{view.territory.title}</h1>
						<div class="flex items-center gap-3 text-sm font-bold text-muted">
							<ProgressBar
								class="w-28"
								value={done}
								max={view.zones.length}
								label="Zonas conquistadas"
							/>
							{done} de {view.zones.length} zonas
						</div>
					</div>
					<StreakBadge
						streak={map.streak}
						onPause={async (days) => {
							await map.pauseStreak(days);
							await invalidateAll();
						}}
					/>
				</header>
				<TerritoryExplorer {view} />
			</div>
			<aside class="lg:sticky lg:top-4">
				{#if fresh}
					<!-- Isla sin evidencia: antes de la primera expedición se ofrece el diagnóstico. -->
					<DiagnosticOffer diagnosticHref="/diagnostic" studyHref="/study" />
				{:else}
					<ExpeditionPanel outlook={day.outlook} minutes={day.minutes} today={day.today} href="/study" />
				{/if}
			</aside>
		</div>
	{/if}
{/if}
