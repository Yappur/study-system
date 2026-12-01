<script lang="ts">
	import { es } from '#lib/shared/i18n/es';
	import Button from '#lib/shared/ui/Button.svelte';
	import { buildHandoffPrompt, HANDOFF_CHATS, type HandoffContext } from '../domain/handoff-prompt';

	interface Props {
		context: HandoffContext;
	}

	let { context }: Props = $props();

	let open = $state(false);
	let copied = $state<boolean | null>(null);
	const prompt = $derived(buildHandoffPrompt(context));

	async function copy() {
		open = true;
		try {
			await navigator.clipboard.writeText(prompt);
			copied = true;
		} catch {
			// Sin permiso de portapapeles (o sin contexto seguro): se muestra el texto para copiar.
			copied = false;
		}
	}
</script>

{#if !open}
	<Button variant="ghost" class="self-start" onclick={copy}>✨ {es.assist.button}</Button>
{:else}
	<div class="flex flex-col gap-2 rounded-card border border-line bg-card p-3 text-sm">
		<p class="text-muted">{es.assist.explain}</p>
		<p aria-live="polite">
			{#if copied !== null}{copied ? es.assist.copied : es.assist.copyFailed}{/if}
		</p>
		{#if copied === false}
			<textarea class="min-h-32 rounded-card border border-line p-2" readonly value={prompt}></textarea>
		{/if}
		<ul class="flex flex-wrap gap-2">
			{#each HANDOFF_CHATS as chat (chat.name)}
				<li>
					<a
						class="inline-flex min-h-11 items-center rounded-card px-3 text-accent hover:bg-accent-soft"
						href={chat.url}
						target="_blank"
						rel="noopener noreferrer">{chat.name} ↗</a
					>
				</li>
			{/each}
		</ul>
		<Button variant="ghost" class="self-start" onclick={() => (open = false)}>{es.assist.close}</Button>
	</div>
{/if}
