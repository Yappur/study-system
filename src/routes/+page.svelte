<script lang="ts">
	import {
		ExpeditionPanel,
		StreakBadge,
		TerritoryExplorer,
		type TerritoryView,
		Welcome
	} from '#lib/modules/motivation';
	import { DiagnosticOffer, type SessionPlan } from '#lib/modules/study';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import Skeleton from '#lib/shared/ui/Skeleton.svelte';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let starting = $state(false);
	const companion = getCompanion();

	type Home = Awaited<PageProps['data']['home']>;
	// Se guarda lo último cargado: al recargar datos (invalidateAll) se sigue viendo la pantalla
	// anterior y el skeleton aparece solo en la primera carga.
	let home = $state<{ value: Home } | null>(null);
	$effect(() => {
		let live = true;
		data.home.then((value) => {
			if (live) home = { value };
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
			<Skeleton loading label="Cargando tu territorio" class="h-24 rounded-card bg-surface" />
			<Skeleton loading class="aspect-[4/3] rounded-card bg-surface" />
		</div>
		<Skeleton loading class="h-64 rounded-card bg-surface" />
	</div>
{:else if !home.value}
	<Card tone="mirage"><p>{es.app.storageUnavailable}</p></Card>
{:else if home.value.kind === 'welcome'}
	{@const welcome = home.value}
	{#if welcome.territories === null}
		<Card tone="mirage"><p>{es.app.contentUnavailable}</p></Card>
	{:else if welcome.territories.length === 0}
		<Card><p>{es.app.noTerritory}</p></Card>
	{:else}
		<Welcome
			territories={welcome.territories}
			busy={starting}
			onStart={async (id, chosen) => {
				starting = true;
				await Promise.all([companion.choose(chosen), welcome.choose(id)]);
				await invalidateAll();
				starting = false;
			}}
		/>
	{/if}
{:else if !home.value.view.ok}
	<Card tone="mirage">
		<p>{home.value.view.error === 'not-found' ? es.app.noTerritory : es.app.contentUnavailable}</p>
	</Card>
{:else if home.value.view.ok}
	{@const map = home.value}
	{@const view = home.value.view.value}
	{@const done = view.count.conquered + view.count.eroding}
	{@const day = outlook(view, map.plan)}
	{@const fresh = view.zones.every((z) => z.state === 'fog' || z.state === 'open')}
	<div class="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
		<div class="flex flex-col gap-4">
			<header class="flex items-start justify-between gap-3">
				<div class="flex flex-col gap-2">
					<p class="text-xs font-bold tracking-wide text-muted uppercase">{es.home.yourTerritory}</p>
					<h1 class="font-display text-3xl leading-tight font-extrabold">{view.territory.title}</h1>
					<div class="flex items-center gap-3 text-xs text-muted">
						<div
							class="h-2 w-28 overflow-hidden rounded-chip bg-surface-2"
							role="progressbar"
							aria-valuemin={0}
							aria-valuemax={view.zones.length}
							aria-valuenow={done}
							aria-label="Zonas conquistadas"
						>
							<div
								class="h-full bg-primary"
								style:width="{(done / Math.max(view.zones.length, 1)) * 100}%"
							></div>
						</div>
						{done} de {view.zones.length} zonas
					</div>
				</div>
				<div class="flex items-center gap-2">
					<StreakBadge
						streak={map.streak}
						onPause={async (days) => {
							await map.pauseStreak(days);
							await invalidateAll();
						}}
					/>
					<a
						href="/profile"
						class="grid size-11 place-items-center rounded-full border border-line bg-surface lg:hidden"
						aria-label="Perfil · {companion.current.name}"
					>
						<Companion size={36} />
					</a>
				</div>
			</header>
			<TerritoryExplorer {view} />
		</div>
		<aside class="lg:sticky lg:top-4">
			{#if fresh}
				<!-- Territorio sin evidencia: antes de la primera expedición se ofrece el diagnóstico. -->
				<DiagnosticOffer diagnosticHref="/diagnostic" studyHref="/study" />
			{:else}
				<ExpeditionPanel outlook={day.outlook} minutes={day.minutes} today={day.today} href="/study" />
			{/if}
		</aside>
	</div>
{/if}
