<script lang="ts">
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { COMPANION_IDS, COMPANIONS, type CompanionId } from '#lib/shared/companion/catalog';
	import Button from '#lib/shared/ui/Button.svelte';
	import CompanionView from './CompanionView.svelte';

	// «Elegí tu compañero» (ux.md → «Elegí tu compañero»): un carrusel con el compañero en 3D,
	// su nombre y su frase. Guardar la elección (preferencia local) lo hace quien lo usa.
	interface Props {
		/** El compañero que se muestra primero: el elegido, si ya hay uno. */
		initial: CompanionId;
		onChoose: (id: CompanionId) => void;
		busy?: boolean;
		/** Texto del botón principal; por defecto «Elegir a {nombre}». */
		action?: (name: string) => string;
	}

	let { initial, onChoose, busy = false, action = (name) => `Elegir a ${name}` }: Props = $props();

	// Solo el valor inicial: después manda el carrusel.
	let index = $state(untrack(() => Math.max(COMPANION_IDS.indexOf(initial), 0)));
	const shown = $derived(COMPANIONS[COMPANION_IDS[index] ?? COMPANION_IDS[0]]);

	const step = (delta: number) => {
		index = (index + delta + COMPANION_IDS.length) % COMPANION_IDS.length;
	};

	/** Con el foco en los controles del carrusel, las flechas del teclado lo mueven. */
	function keys(event: KeyboardEvent) {
		if (event.key === 'ArrowRight') step(1);
		if (event.key === 'ArrowLeft') step(-1);
	}

	// Deslizar sobre el nombre y la frase cambia de compañero; sobre el modelo, lo hace girar.
	let swipeFrom: number | null = null;
	function swipeEnd(event: PointerEvent) {
		if (swipeFrom === null) return;
		const dx = event.clientX - swipeFrom;
		swipeFrom = null;
		if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
	}
</script>

<section
	class="flex flex-col gap-4"
	aria-roledescription="carrusel"
	aria-label="Compañeros"
>
	<div class="relative overflow-hidden rounded-card border border-line bg-bg-deep">
		<div
			class="pointer-events-none absolute inset-x-[15%] bottom-[8%] h-[12%] rounded-[50%] bg-progress/10 blur-xl"
			aria-hidden="true"
		></div>
		<CompanionView id={shown.id} class="mx-auto w-full max-w-80" />
		<button
			type="button"
			class="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-surface/80 text-text hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-primary"
			aria-label="Compañero anterior"
			onclick={() => step(-1)}
			onkeydown={keys}
		>
			<ChevronLeft size={22} aria-hidden="true" />
		</button>
		<button
			type="button"
			class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-surface/80 text-text hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-primary"
			aria-label="Compañero siguiente"
			onclick={() => step(1)}
			onkeydown={keys}
		>
			<ChevronRight size={22} aria-hidden="true" />
		</button>
	</div>

	<div
		class="touch-pan-y"
		role="presentation"
		onpointerdown={(event) => (swipeFrom = event.clientX)}
		onpointerup={swipeEnd}
		onpointercancel={() => (swipeFrom = null)}
	>
		<div class="flex flex-col items-center gap-1 text-center" aria-live="polite">
			<p class="sr-only">{index + 1} de {COMPANION_IDS.length}</p>
			<p class="font-display text-2xl font-extrabold">{shown.name}</p>
			<p class="text-xs font-bold tracking-wide text-progress uppercase">{shown.species}</p>
			<p class="mt-1 max-w-sm text-text-soft">{shown.intro}</p>
		</div>
	</div>

	<div class="flex justify-center gap-1">
		{#each COMPANION_IDS as id, i (id)}
			<button
				type="button"
				class="grid size-11 place-items-center"
				aria-label="Ver a {COMPANIONS[id].name}"
				aria-current={i === index ? 'true' : undefined}
				onclick={() => (index = i)}
				onkeydown={keys}
			>
				<span class="block size-2.5 rounded-full {i === index ? 'bg-primary' : 'bg-line'}"></span>
			</button>
		{/each}
	</div>

	<Button disabled={busy} onclick={() => onChoose(shown.id)}>{action(shown.name)}</Button>
</section>
