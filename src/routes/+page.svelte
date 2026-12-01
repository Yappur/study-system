<script lang="ts">
	import { StreakBadge } from '#lib/modules/motivation';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{es.app.name}</title>
</svelte:head>

<header>
	<h1 class="text-3xl font-bold text-accent">{es.app.name}</h1>
	<p class="text-muted">{es.app.tagline}</p>
</header>

{#if data.home}
	{@const home = data.home}
	<StreakBadge
		streak={home.streak}
		onPause={async (days) => {
			await home.pauseStreak(days);
			await invalidateAll();
		}}
	/>
	<p>Repasos vencidos: {home.dueCount}</p>
	<a class="rounded-card bg-accent px-4 py-3 text-center font-medium text-white" href="/study">
		{es.home.study}
	</a>
	<section class="flex flex-col gap-2">
		<h2 class="text-lg font-semibold">{es.home.territories}</h2>
		{#if home.territories === null}
			<Card tone="danger"><p>{es.app.contentUnavailable}</p></Card>
		{:else}
			{#each home.territories as territory (territory.id)}
				<Card>
					<h3 class="font-semibold">{territory.title}</h3>
					<p class="text-sm text-muted">{territory.summary}</p>
					<a class="inline-block py-2 text-accent" href="/map/{territory.id}">{es.home.openMap}</a>
				</Card>
			{:else}
				<p class="text-muted">{es.app.noTerritory}</p>
			{/each}
		{/if}
	</section>
{:else}
	<Card tone="danger"><p>{es.app.storageUnavailable}</p></Card>
{/if}
