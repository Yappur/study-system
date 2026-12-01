<script lang="ts">
	import { TerritoryExplorer } from '#lib/modules/motivation';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const view = $derived(data.map?.view);
	const title = $derived(view?.ok ? `${es.map.title}: ${view.value.territory.title}` : es.app.name);
</script>

<svelte:head>
	<title>{title}</title>
</svelte:head>

{#if !data.map}
	<Card tone="danger"><p>{es.app.storageUnavailable}</p></Card>
{:else if data.map.view.ok}
	{@const map = data.map}
	<h1 class="text-2xl font-bold">{title}</h1>
	<a class="text-accent" href="/study">{es.home.study}</a>
	<TerritoryExplorer
		view={data.map.view.value}
		onSetGoal={async (id) => {
			await map.setGoal(id);
			await invalidateAll();
		}}
	/>
{:else}
	<Card tone="danger">
		<p>{data.map.view.error === 'not-found' ? es.home.noMap : es.app.contentUnavailable}</p>
	</Card>
{/if}
