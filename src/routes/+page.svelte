<script lang="ts">
	import {
		ExpeditionPanel,
		StreakBadge,
		TerritoryExplorer,
		type TerritoryView,
		Welcome
	} from '#lib/modules/motivation';
	import type { SessionPlan } from '#lib/modules/study';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let starting = $state(false);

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

{#if !data.home}
	<Card tone="mirage"><p>{es.app.storageUnavailable}</p></Card>
{:else if data.home.kind === 'welcome'}
	{@const home = data.home}
	{#if home.territories === null}
		<Card tone="mirage"><p>{es.app.contentUnavailable}</p></Card>
	{:else if home.territories.length === 0}
		<Card><p>{es.app.noTerritory}</p></Card>
	{:else}
		<Welcome
			territories={home.territories}
			busy={starting}
			onStart={async (id) => {
				starting = true;
				await home.choose(id);
				await invalidateAll();
				starting = false;
			}}
		/>
	{/if}
{:else if !data.home.view.ok}
	<Card tone="mirage">
		<p>{data.home.view.error === 'not-found' ? es.app.noTerritory : es.app.contentUnavailable}</p>
	</Card>
{:else}
	{@const home = data.home}
	{@const view = data.home.view.value}
	{@const done = view.count.conquered + view.count.eroding}
	{@const day = outlook(view, home.plan)}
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
				<StreakBadge
					streak={home.streak}
					onPause={async (days) => {
						await home.pauseStreak(days);
						await invalidateAll();
					}}
				/>
			</header>
			<TerritoryExplorer {view} />
		</div>
		<aside class="lg:sticky lg:top-4">
			<ExpeditionPanel outlook={day.outlook} minutes={day.minutes} today={day.today} href="/study" />
		</aside>
	</div>
{/if}
