<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import Card from '#lib/shared/ui/Card.svelte';
	import type { Streak } from '../domain/streak';

	interface Props {
		streak: Streak;
		/** Pausar escribe `StreakPaused` en el diario: lo conecta la ruta con progress. */
		onPause: (days: number) => void;
	}

	let { streak, onPause }: Props = $props();

	let pausing = $state(false);
	let days = $state(3);
</script>

<Card>
	<div class="flex flex-col gap-2">
		<p class="text-lg font-semibold">
			🔥 {streak.days > 0 ? `Días de racha: ${streak.days}` : es.streak.none}
		</p>
		{#if streak.pausedUntil}
			<p class="text-sm text-muted">Racha en pausa hasta el {streak.pausedUntil}.</p>
		{:else}
			<p class="text-sm text-muted">
				{streak.studiedToday ? es.streak.todayDone : es.streak.todayPending}
			</p>
			{#if !pausing}
				<Button variant="ghost" class="self-start" onclick={() => (pausing = true)}>
					{es.streak.pause}
				</Button>
			{:else}
				<form
					class="flex items-end gap-2"
					onsubmit={(event) => {
						event.preventDefault();
						pausing = false;
						onPause(days);
					}}
				>
					<label class="flex flex-col text-sm">
						{es.streak.pauseDays}
						<input
							class="min-h-11 w-20 rounded-card border border-line bg-card px-3"
							type="number"
							min="1"
							max="14"
							bind:value={days}
						/>
					</label>
					<Button type="submit">{es.streak.confirmPause}</Button>
				</form>
			{/if}
		{/if}
	</div>
</Card>
