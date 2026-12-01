// Iluminación y encuadre del compañero. La comparten la escena 3D de la app y el render WebP
// del build (scripts/models), así el render chico y el modelo se ven iguales. Los colores salen
// de los tokens de ux.md: cielo frío, suelo azul marino, luz principal cálida y contraluz verde agua.

export const COMPANION_STAGE = {
	fov: 30,
	/** Distancia de cámara como múltiplo del radio del modelo. */
	distance: 2.6,
	hemisphere: { sky: '#C9D1DE', ground: '#081326', intensity: 1.4 },
	key: { color: '#FFB27A', intensity: 2.4, position: [2.5, 3, 4] },
	fill: { color: '#F3EBDD', intensity: 0.6, position: [-3, 1, 3] },
	rim: { color: '#4FD1C5', intensity: 2.2, position: [-2, 2.5, -4] }
} as const;

export type Vec3 = readonly [number, number, number];
