<script lang="ts">
	import { getApp } from '#lib/composition/browser';
	import { ContinueWithAI, type HandoffContext } from '#lib/modules/assist';
	import type { CheckResult } from '#lib/modules/practice';
	import { type ShownStep, StudySessionView } from '#lib/modules/study';
	import { getCompanion } from '#lib/shared/companion/companion-context';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';
	import { goto } from '$app/navigation';

	// study no conoce a assist (modules.md): la ruta traduce el paso en curso al pedido de IA.
	function handoff(shown: ShownStep, check: CheckResult | undefined): HandoffContext {
		const context: HandoffContext = {
			conceptTitle: shown.details.concept.title,
			objectiveStatement: shown.details.objective.statement,
			answeredWrong: check?.correct === false
		};
		if (shown.kind === 'exercise') {
			context.exercisePrompt = shown.item.variant?.prompt ?? shown.item.exercise.prompt;
		}
		if (check?.feedback.kind === 'misconception') {
			context.misconception = check.feedback.misconception;
		}
		return context;
	}

	const companion = getCompanion();

	type App = Awaited<ReturnType<typeof getApp>>;

	/**
	 * Lo que el resumen final muestra de motivation: el mapa con las zonas ganadas, la racha y el
	 * compañero. Sus componentes se piden recién al terminar: no suman al JS inicial de la ruta.
	 */
	async function gains(app: App, conquered: readonly string[]) {
		const ui = import('#lib/modules/motivation');
		const journal = await app.progress.readJournal();
		const goal = journal.findLast((e) => e.type === 'GoalSet');
		const [view, streak] = await Promise.all([
			goal?.type === 'GoalSet' ? app.motivation.getTerritoryView(goal.payload.territoryId) : null,
			app.motivation.getStreak()
		]);
		const { CompanionView, HexMap } = await ui;
		if (!view?.ok) return { view: null, glow: [], streak, CompanionView, HexMap };
		const glow = view.value.zones
			.filter((z) => z.state === 'conquered' && z.objectives.some((o) => conquered.includes(o)))
			.map((z) => z.conceptId);
		return { view: view.value, glow, streak, CompanionView, HexMap };
	}
</script>

<svelte:head>
	<title>Expedición · {es.app.name}</title>
</svelte:head>

{#await getApp()}
	<p class="text-muted">{es.app.loading}</p>
{:then app}
	<StudySessionView api={app.study} exitHref="/island" onExit={() => goto('/island')}>
		{#snippet stepAside(shown, check)}
			<ContinueWithAI context={handoff(shown, check)} />
		{/snippet}
		{#snippet summaryTop(summary)}
			{@const conquered = summary.changes
				.filter((c) => (c.after === 'solid' || c.after === 'mastered') && c.before !== 'solid')
				.map((c) => c.objectiveId)}
			{#await gains(app, conquered) then gained}
				<!-- El 3D se pide recién acá, con import() dentro de CompanionView (ADR 0006). -->
				<gained.CompanionView id={companion.current.id} class="mx-auto w-48" />
				{#if gained.view}
					<div class="overflow-hidden rounded-card border border-line bg-bg-deep">
						<gained.HexMap view={gained.view} glow={gained.glow} />
					</div>
				{/if}
				<div class="grid grid-cols-2 gap-2">
					<p class="flex flex-col rounded-field bg-surface p-4">
						<span class="font-display text-2xl font-extrabold text-primary">+{gained.glow.length}</span>
						<span class="text-xs text-muted">{es.summary.conquered}</span>
					</p>
					<p class="flex flex-col rounded-field bg-surface p-4">
						<span class="font-display text-2xl font-extrabold">
							{gained.streak.days}
							{gained.streak.days === 1 ? 'día' : 'días'}
						</span>
						<span class="text-xs text-muted">{es.summary.streak}</span>
					</p>
				</div>
			{/await}
		{/snippet}
	</StudySessionView>
{:catch}
	<Card tone="mirage"><p>{es.app.storageUnavailable}</p></Card>
{/await}
