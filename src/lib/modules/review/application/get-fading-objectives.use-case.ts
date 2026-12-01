import { isFading, type MasteryLevel, type makeGetMasteryMap } from '#lib/modules/progress';
import type { ObjectiveId } from '#lib/shared/kernel/ids';
import type { ReviewCardStore } from './ports/review-card-store.port';
import type { Scheduler } from './ports/scheduler.port';

export interface GetFadingObjectivesDeps {
	cards: ReviewCardStore;
	scheduler: Scheduler;
	getMasteryMap: ReturnType<typeof makeGetMasteryMap>;
}

export interface FadingObjective {
	objectiveId: ObjectiveId;
	level: MasteryLevel;
	retrievability: number;
}

/**
 * `fading` cruza dos módulos: el nivel es de progress y la retención es de review. Como progress
 * no puede usar review, se calcula acá, con la regla y el umbral que define progress.
 */
export function makeGetFadingObjectives({
	cards,
	scheduler,
	getMasteryMap
}: GetFadingObjectivesDeps) {
	return async function getFadingObjectives(now: Date): Promise<FadingObjective[]> {
		const mastery = await getMasteryMap();
		const fading: FadingObjective[] = [];
		for (const card of await cards.getAll()) {
			const level = mastery.get(card.objectiveId)?.level ?? 'unseen';
			const retrievability = scheduler.retrievability(card.state, now);
			if (isFading(level, retrievability)) {
				fading.push({ objectiveId: card.objectiveId, level, retrievability });
			}
		}
		return fading.sort((a, b) => a.retrievability - b.retrievability);
	};
}
