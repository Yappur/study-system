<script lang="ts">
	import Companion from '#lib/shared/companion/Companion.svelte';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';

	// Al empezar un territorio sin evidencia: «¿Ya sabés algo de esto?». Elegir «Empiezo de cero»
	// es ir directo a la expedición; la oferta desaparece sola con la primera respuesta.
	interface Props {
		diagnosticHref: string;
		studyHref: string;
	}

	let { diagnosticHref, studyHref }: Props = $props();

	const companion = getCompanion();
</script>

<section
	class="flex flex-col gap-4 rounded-card border border-line bg-surface p-4"
	aria-labelledby="diagnostic-offer"
>
	<div class="flex items-center gap-3">
		<Companion size={52} class="shrink-0" />
		<p class="text-sm">
			<span class="block text-xs font-bold text-primary">{companion.current.name}</span>
			{companion.current.lines.diagnosticOffer}
		</p>
	</div>
	<h2 id="diagnostic-offer" class="font-display text-xl font-bold">{es.diagnostic.offer}</h2>
	<div class="flex flex-col gap-2">
		<Button href={diagnosticHref}>{es.diagnostic.knowSome}</Button>
		<Button variant="secondary" href={studyHref}>{es.diagnostic.fromScratch}</Button>
	</div>
</section>
