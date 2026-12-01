// «Seguir con tu IA» (modules.md → flujos): arma un pedido para un chat externo que el usuario
// abre y pega por su cuenta. Nada vuelve a la app y nada sale sin que el usuario lo copie.

export interface HandoffContext {
	conceptTitle: string;
	objectiveStatement: string;
	/** El enunciado en curso; sin él, el pedido parte de la explicación del concepto. */
	exercisePrompt?: string;
	/** El error típico detectado, si el usuario ya respondió y se reconoció uno. */
	misconception?: { description: string; correction: string };
	/** Ya respondió y falló: el chat parte de ahí en lugar de desde cero. */
	answeredWrong?: boolean;
}

/**
 * El pedido nunca incluye la respuesta correcta: el chat tiene que guiar con preguntas, porque
 * recuperar por cuenta propia es lo que produce aprendizaje (pedagogy.md, principio 1).
 */
export function buildHandoffPrompt(context: HandoffContext): string {
	const lines = [
		`Estoy estudiando «${context.conceptTitle}». Mi objetivo es: ${context.objectiveStatement}`,
		'',
		...(context.exercisePrompt
			? ['Este es el ejercicio en el que estoy:', quote(context.exercisePrompt), '']
			: ['Acabo de leer una explicación y quiero comprobar si la entendí.', ''])
	];
	if (context.misconception) {
		lines.push(`Me equivoqué y el error parece ser este: ${context.misconception.description}`, '');
	} else if (context.answeredWrong) {
		lines.push('Lo intenté y me equivoqué, pero no sé bien en qué.', '');
	}
	lines.push(
		'Ayudame como un tutor:',
		'- No me des la respuesta ni la resolución completa.',
		'- Haceme una pregunta por vez para que yo llegue solo.',
		'- Si me trabo, dame una pista un poco más concreta, nunca el resultado.',
		'- Cuando crea que lo entendí, pedime que lo explique con mis palabras.'
	);
	return lines.join('\n');
}

function quote(text: string): string {
	return text
		.split('\n')
		.map((line) => `> ${line}`)
		.join('\n');
}

/** Chats a los que se puede llevar el pedido. Solo se abren: el texto va por el portapapeles. */
export const HANDOFF_CHATS = [
	{ name: 'ChatGPT', url: 'https://chatgpt.com/' },
	{ name: 'Claude', url: 'https://claude.ai/new' },
	{ name: 'Gemini', url: 'https://gemini.google.com/app' }
] as const;
