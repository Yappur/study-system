import type { ObjectiveId, Uuid } from '#lib/shared/kernel/ids';

/**
 * Estado interno del algoritmo de repaso. Para el dominio es opaco: solo el adaptador del
 * Scheduler lo interpreta. Tiene que poder guardarse como JSON.
 */
export type SchedulerState = Readonly<Record<string, unknown>>;

/** Proyección por objetivo (la unidad de repaso es el objetivo, no la pregunta). */
export interface ReviewCard {
	objectiveId: ObjectiveId;
	/** ISO 8601: como texto también ordena por fecha, y así se indexa en IndexedDB. */
	due: string;
	lastReviewedAt: string;
	/** Último evento aplicado: evita aplicar dos veces el mismo o uno más viejo. */
	lastEventId: Uuid;
	reviews: number;
	state: SchedulerState;
}
