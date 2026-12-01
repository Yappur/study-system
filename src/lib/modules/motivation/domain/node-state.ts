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

/**
 * Estado de una zona (un concepto) a partir del de sus objetivos (ux.md → «Estados»): conquistada
 * si todos están en `solid` o más; se está borrando si además alguno se desvanece; en curso con
 * cualquier evidencia; por explorar si algún objetivo está desbloqueado; si no, niebla.
 */
export function zoneState(objectives: readonly NodeState[]): NodeState {
	if (objectives.length === 0) return 'fog';
	const held = (s: NodeState) => s === 'conquered' || s === 'eroding';
	if (objectives.every(held))
		return objectives.some((s) => s === 'eroding') ? 'eroding' : 'conquered';
	if (objectives.some((s) => held(s) || s === 'progress')) return 'progress';
	return objectives.some((s) => s === 'open') ? 'open' : 'fog';
}
