import type { Brand } from './brand';

// Solo los identificadores que usan 3 o más módulos (project-structure.md).
// Los demás (ConceptId, SessionId…) viven en el dominio de su módulo.
export type TerritoryId = Brand<string, 'TerritoryId'>;
export type ObjectiveId = Brand<string, 'ObjectiveId'>;
export type ExerciseId = Brand<string, 'ExerciseId'>;
export type MisconceptionId = Brand<string, 'MisconceptionId'>;

export type Uuid = Brand<string, 'Uuid'>;
