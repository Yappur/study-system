<script lang="ts">
	// Barra de progreso con el valor en palabras para lectores de pantalla. El ancho se anima una
	// sola vez, al montarse, y no se mueve cuando el valor no cambia.
	interface Props {
		value: number;
		max: number;
		label: string;
		tone?: 'sun' | 'leaf' | 'progress' | 'violet';
		class?: string;
	}

	let { value, max, label, tone = 'sun', class: extra = '' }: Props = $props();

	const fills = { sun: 'bg-sun', leaf: 'bg-leaf', progress: 'bg-progress', violet: 'bg-violet' };
	const percent = $derived(max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0);
</script>

<div
	class="h-2 overflow-hidden rounded-chip bg-text/12 {extra}"
	role="progressbar"
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={value}
	aria-label={label}
>
	<div
		class="h-full rounded-chip transition-[width] duration-500 ease-out {fills[tone]}"
		style:width="{percent}%"
	></div>
</div>
