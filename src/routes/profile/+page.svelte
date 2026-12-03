<script lang="ts">
	import { Flame, Hexagon } from '@lucide/svelte';
	import { getApp } from '#lib/composition/browser';
	import { CompanionPicker } from '#lib/modules/motivation';
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import ProgressBar from '#lib/shared/ui/ProgressBar.svelte';
	import { goto } from '$app/navigation';

	// Perfil: tu progreso en cada isla y la elección del compañero (ux.md → «Perfil»).
	const companion = getCompanion();
	let saving = $state(false);

	async function load() {
		const app = await getApp();
		const catalog = await app.knowledge.listTerritories();
		const [streak, views] = await Promise.all([
			app.motivation.getStreak(),
			Promise.all((catalog.ok ? catalog.value : []).map((t) => app.motivation.getTerritoryView(t.id)))
		]);
		const islands = views.flatMap((v) => (v.ok ? [v.value] : []));
		const done = (v: (typeof islands)[number]) => v.count.conquered + v.count.eroding;
		return {
			streak: streak.days,
			cleared: islands.reduce((sum, v) => sum + done(v), 0),
			islands: islands.map((v) => ({
				id: v.territory.id,
				title: v.territory.title,
				done: done(v),
				total: v.zones.length
			}))
		};
	}
</script>

<svelte:head>
	<title>Perfil · {es.app.name}</title>
</svelte:head>

<section class="mx-auto flex w-full max-w-md flex-col gap-6" aria-labelledby="profile-title">
	<header class="flex flex-col items-center gap-2 text-center">
		<Companion size={112} />
		<h1 id="profile-title" class="text-2xl font-bold">{companion.current.name} y vos</h1>
	</header>

	{#await load() then stats}
		<div class="grid grid-cols-2 gap-3">
			<div class="flex flex-col gap-1 rounded-card border border-line bg-surface p-4">
				<Flame size={20} class="text-primary" aria-hidden="true" />
				<span class="font-display text-2xl font-extrabold">{stats.streak}</span>
				<span class="text-xs font-bold text-muted">{stats.streak === 1 ? 'día' : 'días'} de racha</span>
			</div>
			<div class="flex flex-col gap-1 rounded-card border border-line bg-surface p-4">
				<Hexagon size={20} class="text-leaf" aria-hidden="true" />
				<span class="font-display text-2xl font-extrabold">{stats.cleared}</span>
				<span class="text-xs font-bold text-muted">
					{stats.cleared === 1 ? 'zona despejada' : 'zonas despejadas'}
				</span>
			</div>
		</div>

		<div class="flex flex-col gap-3">
			<h2 class="text-base font-bold">Tus islas</h2>
			<ul class="flex flex-col gap-2">
				{#each stats.islands as island (island.id)}
					<li class="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
						<div class="flex items-baseline justify-between gap-3">
							<span class="text-sm font-bold">{island.title}</span>
							<span class="text-xs font-bold text-muted">{island.done} de {island.total}</span>
						</div>
						<ProgressBar value={island.done} max={island.total} label="Zonas de {island.title}" />
					</li>
				{/each}
			</ul>
		</div>
	{/await}

	<div class="flex flex-col gap-3">
		<h2 class="text-base font-bold">Tu compañero</h2>
		<CompanionPicker
			initial={companion.current.id}
			busy={saving}
			action={(name) =>
				name === companion.current.name ? `Seguir con ${name}` : `Elegir a ${name}`}
			onChoose={async (id) => {
				saving = true;
				await companion.choose(id);
				saving = false;
				await goto('/');
			}}
		/>
	</div>
</section>
