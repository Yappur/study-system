<script lang="ts">
	import { Flame } from '@lucide/svelte';
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import type { Streak } from '../domain/streak';

	// Chip de racha. Al tocarlo se ve el estado de hoy y se puede pausar.
	interface Props {
		streak: Streak;
		/** Pausar escribe `StreakPaused` en el diario: lo conecta la ruta con progress. */
		onPause: (days: number) => void;
	}

	let { streak, onPause }: Props = $props();

	let open = $state(false);
	let pausing = $state(false);
	let days = $state(3);
</script>

<div class="relative">
	<button
		type="button"
		class="inline-flex min-h-11 items-center gap-1.5 rounded-chip border border-line bg-surface px-3 text-sm font-semibold whitespace-nowrap"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<Flame size={16} class="text-primary" />
		{streak.days} {streak.days === 1 ? 'día' : 'días'}
	</button>

	{#if open}
		<div
			class="absolute top-full right-0 z-10 mt-2 flex w-64 flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-lg"
		>
			{#if streak.days === 0}
				<p class="text-sm">{es.streak.none}</p>
			{/if}
			{#if streak.pausedUntil}
				<p class="text-sm text-muted">Racha en pausa hasta el {streak.pausedUntil}.</p>
			{:else}
				<p class="text-sm text-muted">
					{streak.studiedToday ? es.streak.todayDone : es.streak.todayPending}
				</p>
				{#if !pausing}
					<Button variant="secondary" onclick={() => (pausing = true)}>{es.streak.pause}</Button>
				{:else}
					<form
						class="flex items-end gap-2"
						onsubmit={(event) => {
							event.preventDefault();
							pausing = false;
							open = false;
							onPause(days);
						}}
					>
						<label class="flex flex-col text-sm text-muted">
							{es.streak.pauseDays}
							<input
								class="min-h-11 w-20 rounded-field border border-line bg-surface-2 px-3 text-text"
								type="number"
								min="1"
								max="14"
								bind:value={days}
							/>
						</label>
						<Button variant="secondary" type="submit">{es.streak.confirmPause}</Button>
					</form>
				{/if}
			{/if}
		</div>
	{/if}
</div>
