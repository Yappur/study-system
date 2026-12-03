// Cómo se ve cada zona en el mapa 3D (ADR 0007): el tipo de terreno según su estado y la
// posición y altura en el mundo de la escena. Funciones puras: la escena solo las dibuja.

import { HEX_SIZE } from './hex-layout';
import type { NodeState } from './node-state';
import type { ZoneTier } from './zone-height';

export type Terrain = 'unexplored' | 'unlocked' | 'progress' | 'completed' | 'mastered' | 'eroding';

export function terrainOf({ state, mastered }: { state: NodeState; mastered: boolean }): Terrain {
	if (state === 'conquered') return mastered ? 'mastered' : 'completed';
	if (state === 'eroding') return 'eroding';
	if (state === 'progress') return 'progress';
	return state === 'open' ? 'unlocked' : 'unexplored';
}

/** Alto del prisma por nivel, con el radio del hexágono como unidad. */
export const TIER_HEIGHT: Record<ZoneTier, number> = { 1: 0.35, 2: 0.7, 3: 1.15, 4: 1.8 };

export interface WorldSpot {
	x: number;
	z: number;
	height: number;
}

/** El mapa 2D va de la raíz (abajo) hacia afuera; en el mundo, «abajo» es hacia la cámara (+z). */
export function toWorld(zone: { x: number; y: number; tier: ZoneTier }): WorldSpot {
	return { x: zone.x / HEX_SIZE, z: zone.y / HEX_SIZE, height: TIER_HEIGHT[zone.tier] };
}
