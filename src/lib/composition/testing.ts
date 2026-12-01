import {
	makeContentLibrary,
	makeGetNeighborhood,
	makeGetObjective,
	makeGetPathTo,
	makeGetRequiredGraph,
	makeGetTerritory,
	makeGetUnlockedObjectives,
	makeListTerritories,
	type PublishedTerritory
} from '#lib/modules/knowledge';
import { makeMemoryContentSource } from '#lib/modules/knowledge/infrastructure/memory-content-source';
import { makeGetStreak, makeGetTerritoryView } from '#lib/modules/motivation';
import { checkAnswer, getNextHint, makePickExercise } from '#lib/modules/practice';
import { makeKnowledgeExerciseSource } from '#lib/modules/practice/infrastructure/knowledge-exercise-source';
import {
	explanationRequirementFrom,
	makeEventFeed,
	makeGetActiveMisconceptions,
	makeGetCalibration,
	makeGetMastery,
	makeGetMasteryMap,
	makeGetPendingMirages,
	makeReadJournal,
	makeRebuildProjections,
	makeRecordEvent
} from '#lib/modules/progress';
import { makeMemoryJournalStore } from '#lib/modules/progress/infrastructure/memory-journal-store';
import { makeMemoryMasteryStore } from '#lib/modules/progress/infrastructure/memory-mastery-store';
import { makeMemoryPreferenceStore } from '#lib/modules/progress/infrastructure/memory-preference-store';
import {
	makeApplyAnswer,
	makeGetDueObjectives,
	makeGetFadingObjectives,
	makeGetForecast,
	makeGetRetrievability,
	makeRebuildCards
} from '#lib/modules/review';
import { makeMemoryReviewCardStore } from '#lib/modules/review/infrastructure/memory-review-card-store';
import { makeMemoryScheduler } from '#lib/modules/review/infrastructure/memory-scheduler';
import {
	makeDiagnostic,
	makeFinishSession,
	makePlanSession,
	makePrepareStep,
	makeStartSession,
	makeSubmitStep
} from '#lib/modules/study';
import type { Clock } from '#lib/shared/kernel/clock';
import { uuidV7Generator } from '#lib/shared/kernel/id-generator';
import { seededRandomSource } from '#lib/shared/kernel/random-source';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface TestCoreOptions {
	territories: PublishedTerritory[];
	/** Momento inicial del reloj de prueba. */
	now?: string;
	seed?: number;
}

/**
 * El núcleo de aprendizaje armado a mano con adaptadores en memoria, reloj controlable y azar
 * con semilla: todo determinista. Es la composición para tests (architecture.md).
 */
export function createTestCore({
	territories,
	now = '2026-12-01T10:00:00.000Z',
	seed = 1
}: TestCoreOptions) {
	let current = Date.parse(now);
	const clock: Clock = { now: () => new Date(current) };
	const random = seededRandomSource(seed);
	const ids = uuidV7Generator(clock, random);

	const library = makeContentLibrary({
		source: makeMemoryContentSource(territories),
		visibleStatuses: ['draft', 'reviewed', 'published']
	});
	const getObjective = makeGetObjective({ library });
	const knowledge = {
		listTerritories: makeListTerritories({ library }),
		getTerritory: makeGetTerritory({ library }),
		getObjective,
		getUnlockedObjectives: makeGetUnlockedObjectives({ library }),
		getPathTo: makeGetPathTo({ library }),
		getRequiredGraph: makeGetRequiredGraph({ library }),
		getNeighborhood: makeGetNeighborhood({ library })
	};

	const practice = {
		pickExercise: makePickExercise({
			exercises: makeKnowledgeExerciseSource({ getObjective }),
			random
		}),
		checkAnswer,
		getNextHint
	};

	const journal = makeMemoryJournalStore();
	const mastery = makeMemoryMasteryStore();
	const feed = makeEventFeed();
	const requiresExplanation = explanationRequirementFrom(getObjective);
	const getMasteryMap = makeGetMasteryMap({ mastery });
	const readJournal = makeReadJournal({ journal });
	const progress = {
		record: makeRecordEvent({ journal, mastery, feed, clock, ids, requiresExplanation }),
		getMastery: makeGetMastery({ mastery }),
		getMasteryMap,
		getCalibration: makeGetCalibration({ journal }),
		getActiveMisconceptions: makeGetActiveMisconceptions({ journal }),
		getPendingMirages: makeGetPendingMirages({ journal }),
		readJournal,
		rebuildProjections: makeRebuildProjections({ journal, mastery, requiresExplanation }),
		subscribe: feed.subscribe,
		preferences: makeMemoryPreferenceStore()
	};

	const cards = makeMemoryReviewCardStore();
	const scheduler = makeMemoryScheduler();
	const review = {
		getDueObjectives: makeGetDueObjectives({ cards }),
		getRetrievability: makeGetRetrievability({ cards, scheduler }),
		getForecast: makeGetForecast({ cards }),
		getFadingObjectives: makeGetFadingObjectives({ cards, scheduler, getMasteryMap }),
		rebuildCards: makeRebuildCards({ cards, scheduler, readJournal })
	};
	feed.subscribe(makeApplyAnswer({ cards, scheduler }));

	const study = {
		planSession: makePlanSession({
			clock,
			random,
			listTerritories: knowledge.listTerritories,
			getObjective,
			getUnlockedObjectives: knowledge.getUnlockedObjectives,
			getPathTo: knowledge.getPathTo,
			readJournal,
			getMasteryMap,
			getPendingMirages: progress.getPendingMirages,
			getDueObjectives: review.getDueObjectives
		}),
		startSession: makeStartSession({ record: progress.record, getMasteryMap, ids, clock }),
		prepareStep: makePrepareStep({ getObjective, pickExercise: practice.pickExercise }),
		submitStep: makeSubmitStep({ record: progress.record }),
		diagnostic: makeDiagnostic({
			getRequiredGraph: knowledge.getRequiredGraph,
			getObjective,
			pickExercise: practice.pickExercise,
			record: progress.record,
			ids
		}),
		finishSession: makeFinishSession({
			record: progress.record,
			getMasteryMap,
			getCalibration: progress.getCalibration,
			getForecast: review.getForecast,
			getObjective,
			clock
		})
	};

	const motivation = {
		getTerritoryView: makeGetTerritoryView({
			clock,
			getTerritory: knowledge.getTerritory,
			getUnlockedObjectives: knowledge.getUnlockedObjectives,
			getMasteryMap,
			getFadingObjectives: review.getFadingObjectives,
			readJournal
		}),
		// Los tests usan días UTC: el resultado no depende de la zona horaria de la máquina.
		getStreak: makeGetStreak({
			clock,
			readJournal,
			localDay: (at) => at.toISOString().slice(0, 10)
		})
	};

	return {
		clock: {
			now: clock.now,
			advanceDays(days: number) {
				current += days * DAY_MS;
			}
		},
		knowledge,
		practice,
		progress,
		review,
		study,
		motivation
	};
}

export type TestCore = ReturnType<typeof createTestCore>;
