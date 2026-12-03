<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import { LEGEND, ZONE_STYLE } from './zone-style';
</script>

<ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
	{#each LEGEND as state (state)}
		<li class="inline-flex items-center gap-1.5">
			<span class="size-3 rounded-sm {ZONE_STYLE[state].chip}" aria-hidden="true"></span>
			{es.map.state[state]}
		</li>
	{/each}
	<li class="inline-flex items-center gap-1.5">
		<span class="size-3 rounded-sm bg-violet" aria-hidden="true"></span>
		Dominada
	</li>
</ul>
