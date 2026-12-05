// API pública de knowledge. Los adaptadores (contenido estático, memoria) no se exportan:
// solo la raíz de composición los instancia.

export {
	type ContentLibrary,
	type ContentLibraryDeps,
	makeContentLibrary,
	type TerritoryStatus
} from './application/content-library';
export { makeGetNeighborhood } from './application/get-neighborhood.use-case';
export { makeGetObjective } from './application/get-objective.use-case';
export { makeGetPathTo } from './application/get-path-to.use-case';
export { makeGetRequiredGraph } from './application/get-required-graph.use-case';
export { makeGetTerritory } from './application/get-territory.use-case';
export { makeGetUnlockedObjectives } from './application/get-unlocked-objectives.use-case';
export { makeListTerritories } from './application/list-territories.use-case';
export type { ContentError, ContentSource } from './application/ports/content-source.port';
export type { ConceptLink, Neighborhood } from './domain/neighborhood';
export type { ObjectiveDetails } from './domain/objective-details';
export type { RequiredGraph } from './domain/prerequisite-graph';
export type {
	NumericVariant,
	PublishedCatalogEntry,
	PublishedExercise,
	PublishedNumericExercise,
	PublishedTerritory
} from './domain/published-territory';
export type {
	Concept,
	ExerciseContext,
	Misconception,
	Objective,
	ObjectiveLevel,
	TerritoryCategory
} from './domain/territory.schema';
