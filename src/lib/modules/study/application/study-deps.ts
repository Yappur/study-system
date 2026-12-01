import type {
	makeGetObjective,
	makeGetPathTo,
	makeGetUnlockedObjectives,
	makeListTerritories
} from '#lib/modules/knowledge';
import type { makePickExercise } from '#lib/modules/practice';
import type {
	makeGetCalibration,
	makeGetMasteryMap,
	makeGetPendingMirages,
	makeReadJournal,
	makeRecordEvent
} from '#lib/modules/progress';
import type { makeGetDueObjectives, makeGetForecast } from '#lib/modules/review';

// Las APIs públicas que study usa, tal como las arma la raíz de composición. No son puertos
// nuevos: son los casos de uso de otros módulos (modules.md → study «Usa»).

export type ListTerritories = ReturnType<typeof makeListTerritories>;
export type GetObjective = ReturnType<typeof makeGetObjective>;
export type GetPathTo = ReturnType<typeof makeGetPathTo>;
export type GetUnlockedObjectives = ReturnType<typeof makeGetUnlockedObjectives>;
export type PickExercise = ReturnType<typeof makePickExercise>;
export type RecordEvent = ReturnType<typeof makeRecordEvent>;
export type ReadJournal = ReturnType<typeof makeReadJournal>;
export type GetMasteryMap = ReturnType<typeof makeGetMasteryMap>;
export type GetPendingMirages = ReturnType<typeof makeGetPendingMirages>;
export type GetCalibration = ReturnType<typeof makeGetCalibration>;
export type GetDueObjectives = ReturnType<typeof makeGetDueObjectives>;
export type GetForecast = ReturnType<typeof makeGetForecast>;
