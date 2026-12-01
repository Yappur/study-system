# Modelo de datos

Hay dos tipos de datos completamente separados:

| Tipo                  | Qué es                                            | Dónde vive                                | Cambia por              |
| --------------------- | ------------------------------------------------- | ----------------------------------------- | ----------------------- |
| **Contenido**         | Territorios, conceptos, objetivos, ejercicios.     | Repo → archivos estáticos → caché offline. | Publicación (build).    |
| **Datos del usuario** | Lo que el usuario hizo.                            | IndexedDB (y servidor si hay cuenta).      | Eventos del usuario.    |

El contenido es igual para todos. Los datos del usuario referencian el contenido **solo por identificador**.

## Contenido (módulo `knowledge` y `practice`)

```
Territory
 ├── id, title, summary, version, status (draft | reviewed | published)
 ├── concepts: Concept[]
 │    ├── id, title, summary, whyItMatters
 │    └── explanations: { intuition, analogy, example, formal, limits }
 ├── objectives: Objective[]
 │    ├── id, conceptId, statement
 │    ├── level: remember | understand | apply | transfer
 │    └── explainChecklist?: string[]          (para ejercicios de explicación)
 ├── prerequisites: { from: ObjectiveId, to: ObjectiveId, strength: required | recommended, reason }[]
 ├── relations: { from: ConceptId, to: ConceptId, type: RelationType }[]
 ├── misconceptions: { id, objectiveId, description, correction }[]
 ├── exercises: Exercise[]
 │    ├── id, objectiveId, type, prompt, hints[], contexts[] (pretest | practice | review | challenge)
 │    └── (campos según tipo: ver territory-format.md)
 └── sources: { id, title, author?, url?, kind }[]
```

- `RelationType`: `part_of`, `applies_to`, `related_to`, `shares_foundations_with`, `derived_from`.
- Solo `prerequisites` debe formar un **grafo acíclico**. Las relaciones pueden tener ciclos.
- Los identificadores son estables entre versiones. Renombrar un objetivo **no cambia su id**; eliminarlo se marca como `deprecated` en lugar de borrarlo, para no romper el diario de los usuarios.

## Datos del usuario (módulo `progress`)

### Sobre de evento

```ts
interface JournalEvent<TType extends string, TPayload> {
  id: string;            // UUIDv7 (ordenable por tiempo)
  type: TType;
  schemaVersion: number; // versión del payload de ese tipo
  occurredAt: string;    // ISO 8601, reloj del dispositivo
  payload: TPayload;
}
```

### Tipos de evento (MVP)

| Tipo                       | Payload                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| `ObjectiveIntroduced`      | `objectiveId`, `via: pretest \| explanation`                                                            |
| `ExerciseAnswered`         | `exerciseId`, `variantId?`, `objectiveId`, `context`, `correct`, `confidence: 1\|2\|3`, `hintsUsed`, `misconceptionId?`, `durationMs` |
| `ExplanationSelfChecked`   | `objectiveId`, `checkedItems: number`, `totalItems: number`                                             |
| `SessionStarted`           | `sessionId`, `plannedMinutes`                                                                           |
| `SessionCompleted`         | `sessionId`, `completedSteps`                                                                           |
| `GoalSet`                  | `territoryId`, `objectiveId?`                                                                           |
| `StreakPaused`             | `from`, `until`                                                                                         |

Reglas:
- Los eventos **nunca se modifican ni se borran** (salvo cuando el usuario pide borrar sus datos).
- Cambiar el payload de un tipo exige subir `schemaVersion` y mantener la lectura de las versiones anteriores.
- No se guarda la respuesta textual del usuario salvo que sea necesaria para mostrarla en el historial.

### Proyecciones (cachés derivadas)

| Proyección             | Dueño        | Deriva de                                   |
| ---------------------- | ------------ | ------------------------------------------- |
| `ObjectiveMastery`     | `progress`   | todos los eventos del objetivo              |
| `Calibration`          | `progress`   | `confidence` vs `correct`                   |
| `ActiveMisconception`  | `progress`   | `misconceptionId` recientes                 |
| `ReviewCard` (FSRS)    | `review`     | `ExerciseAnswered` del objetivo             |
| `TerritoryView`        | `motivation` | contenido + `ObjectiveMastery` + `ReviewCard` |
| `Streak`               | `motivation` | `SessionCompleted`, `StreakPaused`          |

**Mapeo de respuestas a calificación FSRS** (en el dominio de `review`):

| Resultado                                       | Calificación FSRS |
| ----------------------------------------------- | ----------------- |
| Incorrecto                                      | `Again`           |
| Correcto con pistas                             | `Hard`            |
| Correcto sin pistas, confianza 1 o 2            | `Good`            |
| Correcto sin pistas, confianza 3                | `Easy`            |

### Tablas de IndexedDB (Dexie)

| Tabla          | Clave                 | Índices                          |
| -------------- | --------------------- | -------------------------------- |
| `journal`      | `id`                  | `type`, `occurredAt`, `[payload.objectiveId]`, `synced` |
| `mastery`      | `objectiveId`         | `level`                          |
| `reviewCards`  | `objectiveId`         | `due`                            |
| `meta`         | `key`                 | —                                |

## Servidor (fase 2)

```sql
journal_events (
  user_id        text        not null,
  id             uuid        primary key,   -- el mismo UUIDv7 del cliente
  type           text        not null,
  schema_version int         not null,
  occurred_at    timestamptz not null,
  received_at    timestamptz not null default now(),
  payload        jsonb       not null
)
-- índice: (user_id, received_at, id)
```

- **Subida:** lote de eventos con `INSERT ... ON CONFLICT (id) DO NOTHING` (idempotente).
- **Bajada:** eventos del usuario posteriores al cursor `(received_at, id)`.
- Las proyecciones **no** se guardan en el servidor: cada dispositivo las calcula.
