// Cómo se ve cada objetivo en el mapa. Traduce el progreso real a la metáfora del territorio y
// no decide nada del aprendizaje: si se borra este módulo, el estudio sigue igual (modules.md).

/** Los niveles de la escalera de progress, repetidos acá porque el dominio no importa módulos. */
export type Level = 'unseen' | 'introduced' | 'practicing' | 'solid' | 'mastered';

export type NodeState = 'fog' | 'open' | 'progress' | 'conquered' | 'eroding';

export interface Standing {
	level: Level;
	/** Sus prerrequisitos obligatorios están en `solid`. */
	unlocked: boolean;
	/** `solid` o `mastered` con la retención bajo el umbral (lo calcula review). */
	fading: boolean;
}

export function nodeState({ level, unlocked, fading }: Standing): NodeState {
	if (fading) return 'eroding';
	if (level === 'solid' || level === 'mastered') return 'conquered';
	if (level === 'introduced' || level === 'practicing') return 'progress';
	// Lo que ya se vio nunca vuelve a la niebla, aunque un prerrequisito cambie.
	return unlocked ? 'open' : 'fog';
}
