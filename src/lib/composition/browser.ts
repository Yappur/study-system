import {
	makeContentLibrary,
	makeGetNeighborhood,
	makeGetObjective,
	makeGetPathTo,
	makeGetRequiredGraph,
	makeGetTerritory,
	makeGetUnlockedObjectives,
	makeListTerritories,
	type TerritoryStatus
} from '#lib/modules/knowledge';
import { makeStaticContentSource } from '#lib/modules/knowledge/infrastructure/static-content-source';
// motivation, practice y study se importan por sus archivos internos y no por su index.ts: el index
// también exporta componentes Svelte, que no se pueden descartar del bundle, y así toda su UI
// entraría en el JS inicial de cada ruta (architecture.md → «Presupuesto de performance»).
import { makeGetStreak } from '#lib/modules/motivation/application/get-streak.use-case';
import { makeGetTerritoryView } from '#lib/modules/motivation/application/get-territory-view.use-case';
import { makePickExercise } from '#lib/modules/practice/application/pick-exercise.use-case';
import { checkAnswer } from '#lib/modules/practice/domain/check-answer';
import { getNextHint } from '#lib/modules/practice/domain/hint-ladder';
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
	makeRecordEvent
} from '#lib/modules/progress';
import {
	makeApplyAnswer,
	makeGetDueObjectives,
	makeGetFadingObjectives,
	makeGetForecast,
	makeGetRetrievability
} from '#lib/modules/review';
import { createTsFsrsScheduler } from '#lib/modules/review/infrastructure/ts-fsrs-scheduler';
import { makeDiagnostic } from '#lib/modules/study/application/diagnostic.use-case';
import { makeFinishSession } from '#lib/modules/study/application/finish-session.use-case';
import { makePlanSession } from '#lib/modules/study/application/plan-session.use-case';
import { makePrepareStep } from '#lib/modules/study/application/prepare-step.use-case';
import { makeStartSession } from '#lib/modules/study/application/start-session.use-case';
import { makeSubmitStep } from '#lib/modules/study/application/submit-step.use-case';
import { systemClock } from '#lib/shared/kernel/clock';
import { uuidV7Generator } from '#lib/shared/kernel/id-generator';
import { cryptoRandomSource } from '#lib/shared/kernel/random-source';
import { dev } from '$app/env';

// Raíz de composición del navegador: el único lugar que conoce Dexie, ts-fsrs y fetch. Se arma
// una sola vez y solo en el cliente (las rutas no se renderizan en el servidor).

/**
 * En producción solo se ve lo publicado. En desarrollo y en el build de los tests e2e
 * (`vite build --mode e2e`) se ven también los borradores, para probar con el contenido real.
 */
const VISIBLE_STATUSES: readonly TerritoryStatus[] =
	dev || import.meta.env.MODE === 'e2e' ? ['draft', 'reviewed', 'published'] : ['published'];

/** Día de calendario en la zona horaria del dispositivo: la racha se vive en días locales. */
export function localDay(at: Date): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

async function createApp() {
	const clock = systemClock;
	const random = cryptoRandomSource;
	const ids = uuidV7Generator(clock, random);

	// Dexie y ts-fsrs viajan en sus propios chunks (ADR 0005): se descargan en paralelo apenas
	// arranca la app y no cuentan en el JS inicial de ninguna ruta.
	const storesLoading = import('./dexie-stores').then((module) => module.openDexieStores());
	const schedulerLoading = createTsFsrsScheduler();

	const library = makeContentLibrary({
		source: makeStaticContentSource({ fetch: (...args) => fetch(...args), baseUrl: '/content' }),
		visibleStatuses: VISIBLE_STATUSES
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

	const { journal, mastery, preferences, cards } = await storesLoading;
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
		subscribe: feed.subscribe,
		preferences
	};

	const scheduler = await schedulerLoading;
	const review = {
		getDueObjectives: makeGetDueObjectives({ cards }),
		getRetrievability: makeGetRetrievability({ cards, scheduler }),
		getForecast: makeGetForecast({ cards }),
		getFadingObjectives: makeGetFadingObjectives({ cards, scheduler, getMasteryMap })
	};
	// Antes de devolver la app: ninguna respuesta puede registrarse sin que review se entere.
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
		getStreak: makeGetStreak({ clock, readJournal, localDay })
	};

	return { clock, knowledge, practice, progress, review, study, motivation };
}

export type BrowserApp = Awaited<ReturnType<typeof createApp>>;

let app: Promise<BrowserApp> | undefined;

/** La app armada. La primera llamada abre las bases y carga ts-fsrs; las siguientes la reusan. */
export function getApp(): Promise<BrowserApp> {
	app ??= createApp();
	return app;
}
