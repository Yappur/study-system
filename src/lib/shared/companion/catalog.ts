// Los compañeros que se pueden elegir (ux.md → «Tu compañero»). Todos hablan igual que Lupi:
// cercanos, rioplatenses, breves (máximo 2 líneas) y nunca culpan. Cambia la personalidad, no
// el mensaje: cada frase explica el mismo porqué pedagógico.

export const COMPANION_IDS = ['erizo', 'sapo', 'carpincho'] as const;
export type CompanionId = (typeof COMPANION_IDS)[number];

export const DEFAULT_COMPANION: CompanionId = 'erizo';
/** Clave de la preferencia local (tabla `meta`, no el diario: ADR 0006). */
export const COMPANION_PREFERENCE = 'companion';

export interface Companion {
	id: CompanionId;
	name: string;
	/** Qué es, en pocas palabras: se lee en la pantalla de elección. */
	species: string;
	/** Su presentación en la pantalla de elección y en la bienvenida. */
	intro: string;
	lines: {
		/** Sondeo: pregunta de un tema que todavía no vio. */
		probe: string;
		/** Refuerzo: antes de volver a la base de un tema trabado. Sigue el enunciado del objetivo. */
		reinforce: string;
		/** Espejismo: error con mucha seguridad. */
		mirage: string;
		/** Frases del día en el inicio (motivation arma cuál toca). */
		recoverAndExplore: string;
		recover: string;
		explore: string;
		allDone: string;
		/** Cierra la frase de zonas que se borran: «Dos zonas se están borrando. ¿Vamos?». */
		go: string;
		/** Diagnóstico: la oferta al empezar un territorio, el aviso de las preguntas y el cierre. */
		diagnosticOffer: string;
		diagnostic: string;
		diagnosticDone: string;
	};
}

export const COMPANIONS: Record<CompanionId, Companion> = {
	erizo: {
		id: 'erizo',
		name: 'Lupi',
		species: 'Erizo explorador',
		intro: 'Llevo mis gafas y mi pañuelo a todas partes. ¿Despejamos la niebla juntos?',
		lines: {
			probe:
				'Todavía no viste este tema. Intentalo igual: equivocarte ahora te ayuda a recordarlo después.',
			reinforce: 'Venís trabado con un tema. Antes reforzamos su base:',
			mirage:
				'Tranqui: los errores que cometés muy seguro son los que mejor se aprenden. Te lo vuelvo a preguntar en unos días.',
			recoverAndExplore: 'Primero recuperamos lo que ya sabés y después despejamos niebla. ¿Vamos?',
			recover: 'Hoy toca recuperar lo que ya conquistaste. Es rápido, ¿vamos?',
			explore: 'Hay una zona nueva esperando detrás de la niebla. ¿Vamos?',
			allDone: 'Por hoy está todo al día. Si querés, practicamos un desafío.',
			go: '¿Vamos?',
			diagnosticOffer:
				'Si ya sabés algo de este tema, te hago unas preguntas y despejo esas zonas.',
			diagnostic:
				'Te pregunto por partes: si acertás, subo de nivel; si no, bajo a la base. Sin pistas, tranqui.',
			diagnosticDone:
				'¡Listo! Despejé lo que ya sabés. En unos días te lo vuelvo a preguntar para confirmarlo.'
		}
	},
	sapo: {
		id: 'sapo',
		name: 'Paco',
		species: 'Sapo con boina',
		intro: 'Salto de zona en zona sin apuro. Lo que aprendemos despacio, queda.',
		lines: {
			probe:
				'Este tema es nuevo. Probá igual, sin miedo: arriesgar ahora hace que después lo recuerdes mejor.',
			reinforce: 'Este tema se te está resistiendo. Damos un saltito atrás y afirmamos la base:',
			mirage:
				'Pasa: cuando estás muy seguro y fallás, ese error se aprende mejor. En unos días te lo vuelvo a preguntar.',
			recoverAndExplore: 'Primero repasamos lo tuyo y después saltamos a algo nuevo. ¿Dale?',
			recover: 'Hoy repasamos lo que ya conquistaste. Un ratito y listo, ¿dale?',
			explore: 'Detrás de la niebla hay una zona nueva. ¿Saltamos?',
			allDone: 'Hoy está todo al día. Si tenés ganas, nos tiramos a un desafío.',
			go: '¿Dale?',
			diagnosticOffer:
				'Si algo de esto ya lo sabés, te hago unas preguntas y despejamos esas zonas.',
			diagnostic:
				'Voy de a saltitos: si acertás, subo; si no, bajo a la base. Sin pistas y sin apuro.',
			diagnosticDone: 'Listo. Despejé lo que ya sabés; en unos días lo repasamos para confirmarlo.'
		}
	},
	carpincho: {
		id: 'carpincho',
		name: 'Mandi',
		species: 'Carpincho con mandarina',
		intro: 'Nada me apura. Vamos de a poco y todos los días, que así se llega lejos.',
		lines: {
			probe:
				'No viste este tema todavía. Respondé igual, tranqui: intentarlo ahora te ayuda a recordarlo.',
			reinforce: 'Este tema viene costando. Mejor volvemos a su base, sin apuro:',
			mirage:
				'Todo bien: los errores que hacés muy seguro son los que mejor se fijan. Te lo pregunto de nuevo en unos días.',
			recoverAndExplore:
				'Primero recuperamos lo que ya sabés y después vamos a lo nuevo, tranqui. ¿Arrancamos?',
			recover: 'Hoy recuperamos lo que ya es tuyo. Es cortito, ¿arrancamos?',
			explore: 'Hay una zona nueva del otro lado de la niebla. ¿Arrancamos?',
			allDone: 'Hoy no falta nada. Si querés, hacemos un desafío con calma.',
			go: '¿Arrancamos?',
			diagnosticOffer:
				'Si ya sabés algo de esto, te pregunto un poco y despejamos esas zonas, tranqui.',
			diagnostic:
				'Te pregunto de a poco: si acertás, subimos; si no, bajamos a la base. Sin pistas, no pasa nada.',
			diagnosticDone:
				'Listo. Ya despejé lo que sabés; en unos días te lo pregunto de nuevo para confirmarlo.'
		}
	}
};

export function isCompanionId(value: unknown): value is CompanionId {
	return COMPANION_IDS.includes(value as CompanionId);
}

/** Render WebP de frente (lo genera pnpm models:build): para tamaños chicos, sin Three.js. */
export const companionImage = (id: CompanionId) => `/companions/${id}.webp`;
/** Modelo comprimido con meshopt: solo lo cargan las pantallas con 3D. */
export const companionModel = (id: CompanionId) => `/companions/${id}.glb`;
