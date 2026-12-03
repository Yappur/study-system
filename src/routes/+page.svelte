<script lang="ts">
	import { Archipelago, StreakBadge, Welcome } from '#lib/modules/motivation';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import Skeleton from '#lib/shared/ui/Skeleton.svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let busy = $state(false);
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
</script>

<svelte:head>
	<title>{es.app.name}</title>
</svelte:head>

{#if !home}
	<div class="flex flex-col gap-5">
		<Skeleton loading label="Cargando tu archipiélago" class="h-16 w-2/3 rounded-card bg-surface" />
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<Skeleton loading class="h-80 rounded-card bg-surface" />
			<Skeleton loading class="h-80 rounded-card bg-surface" />
			<Skeleton loading class="h-80 rounded-card bg-surface" />
		</div>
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
			{busy}
			onStart={async (id, chosen) => {
				busy = true;
				await Promise.all([companion.choose(chosen), welcome.choose(id)]);
				await goto('/island', { invalidateAll: true });
				busy = false;
			}}
		/>
	{/if}
{:else}
	{@const archipelago = home.value}
	<Archipelago
		islands={archipelago.islands}
		currentId={archipelago.currentId}
		{busy}
		onOpen={async (id) => {
			busy = true;
			await archipelago.choose(id);
			await goto('/island', { invalidateAll: true });
			busy = false;
		}}
	>
		{#snippet actions()}
			<StreakBadge
				streak={archipelago.streak}
				onPause={async (days) => {
					await archipelago.pauseStreak(days);
					await invalidateAll();
				}}
			/>
		{/snippet}
	</Archipelago>
{/if}
