// API pública de assist: por ahora solo «Seguir con tu IA» (mvp-scope.md). La detección de la
// IA del navegador y getCapabilities llegan en la fase 3.

export { buildHandoffPrompt, HANDOFF_CHATS, type HandoffContext } from './domain/handoff-prompt';
export { default as ContinueWithAI } from './ui/ContinueWithAI.svelte';
