<script lang="ts">
	import { getApp } from '#lib/composition/browser';
	import { ContinueWithAI, type HandoffContext } from '#lib/modules/assist';
	import type { CheckResult } from '#lib/modules/practice';
	import { type ShownStep, StudySessionView } from '#lib/modules/study';
	import { es } from '#lib/shared/i18n/es';
	import Card from '#lib/shared/ui/Card.svelte';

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
</script>

<svelte:head>
	<title>{es.home.study} · {es.app.name}</title>
</svelte:head>

{#await getApp()}
	<p class="text-muted">{es.app.loading}</p>
{:then app}
	<StudySessionView api={app.study} mapHref={(id) => `/map/${id}`}>
		{#snippet stepAside(shown, check)}
			<ContinueWithAI context={handoff(shown, check)} />
		{/snippet}
	</StudySessionView>
{:catch}
	<Card tone="danger"><p>{es.app.storageUnavailable}</p></Card>
{/await}
