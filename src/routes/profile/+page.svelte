<script lang="ts">
	import { CompanionPicker } from '#lib/modules/motivation';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import { goto } from '$app/navigation';

	// Perfil (ux.md → «6. Perfil»): por ahora solo el compañero.
	const companion = getCompanion();
	let saving = $state(false);
</script>

<svelte:head>
	<title>Perfil · {es.app.name}</title>
</svelte:head>

<section class="mx-auto flex w-full max-w-md flex-col gap-4" aria-labelledby="profile-title">
	<header class="flex flex-col gap-1 text-center">
		<p class="text-xs font-bold tracking-wide text-muted uppercase">Perfil</p>
		<h1 id="profile-title" class="font-display text-3xl font-extrabold">Tu compañero</h1>
	</header>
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
</section>
