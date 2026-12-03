<script lang="ts">
	import { getApp } from '#lib/composition/browser';
	import { DiagnosticView } from '#lib/modules/study';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import { goto } from '$app/navigation';

	type App = Awaited<ReturnType<typeof getApp>>;

	/** El territorio elegido: la última meta del diario. */
	async function load() {
		const app = await getApp();
		const journal = await app.progress.readJournal();
		const goal = journal.findLast((e) => e.type === 'GoalSet');
		return { app, territoryId: goal?.type === 'GoalSet' ? goal.payload.territoryId : null };
	}

	/**
	 * El cierre muestra el mapa con las zonas que salieron de la niebla. motivation se pide recién
	 * al terminar: no suma al JS inicial de la ruta.
	 */
	async function cleared(app: App, territoryId: NonNullable<Awaited<ReturnType<typeof load>>['territoryId']>) {
		const [{ HexMap }, view] = await Promise.all([
			import('#lib/modules/motivation'),
			app.motivation.getTerritoryView(territoryId)
		]);
		if (!view.ok) return null;
		const glow = view.value.zones
			.filter((z) => z.state !== 'fog' && z.state !== 'open')
			.map((z) => z.conceptId);
		return { HexMap, view: view.value, glow };
	}
</script>

<svelte:head>
	<title>{es.diagnostic.title} · {es.app.name}</title>
</svelte:head>

{#await load()}
	<p class="text-muted">{es.app.loading}</p>
{:then { app, territoryId }}
	{#if territoryId}
		<DiagnosticView api={app.study.diagnostic} {territoryId} exitHref="/island" onExit={() => goto('/island')}>
			{#snippet doneTop()}
				{#await cleared(app, territoryId) then map}
					{#if map}
						<div class="overflow-hidden rounded-card border border-line bg-bg-deep">
							<map.HexMap view={map.view} glow={map.glow} />
						</div>
						<p class="flex flex-col rounded-field bg-surface p-4">
							<span class="font-display text-2xl font-extrabold text-progress">{map.glow.length}</span>
							<span class="text-xs text-muted">{es.diagnostic.cleared}</span>
						</p>
					{/if}
				{/await}
			{/snippet}
		</DiagnosticView>
	{:else}
		<Card><p>{es.app.noTerritory}</p></Card>
	{/if}
{:catch}
	<Card tone="mirage"><p>{es.app.storageUnavailable}</p></Card>
{/await}
