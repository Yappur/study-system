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
 ├── id, title, summary, category, version, status (draft | reviewed | published)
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
| `ObjectiveIntroduced` v2    | `objectiveId`, `via: pretest \| explanation \| diagnostic`                                                            |
| `ExerciseAnswered` v3      | `exerciseId`, `variantId?`, `objectiveId`, `sessionId`, `context`, `correct`, `confidence: 1\|2\|3`, `hintsUsed`, `misconceptionId?`, `durationMs`, `selfGraded?` |
| `ExplanationSelfChecked`   | `objectiveId`, `checkedItems: number`, `totalItems: number`                                             |
| `SessionStarted`           | `sessionId`, `plannedMinutes`                                                                           |
| `SessionCompleted`         | `sessionId`, `completedSteps`                                                                           |
| `GoalSet`                  | `territoryId`, `objectiveId?`                                                                           |
| `StreakPaused`             | `from`, `until`                                                                                         |

Reglas:
- Los eventos **nunca se modifican ni se borran** (salvo cuando el usuario pide borrar sus datos).
- Cambiar el payload de un tipo exige subir `schemaVersion` y mantener la lectura de las versiones anteriores.
- No se guarda la respuesta textual del usuario salvo que sea necesaria para mostrarla en el historial.
- `ExerciseAnswered` lleva `sessionId` desde su versión 1: la escalera de dominio cuenta aciertos «en sesiones distintas», y deducir la sesión por el orden del diario falla con sesiones abandonadas o diarios fusionados de dos dispositivos.
- `context` de `ExerciseAnswered`: `pretest | practice | review | challenge | diagnostic`. En el diagnóstico, `sessionId` agrupa sus respuestas (no hay `SessionStarted`) y `hintsUsed` es siempre 0.
- **Historial de versiones.** `ObjectiveIntroduced` v2 sumó `via: diagnostic` y `ExerciseAnswered` v2 sumó `context: diagnostic`. Las v2 solo amplían valores: un payload v1 se lee tal cual, sin conversión. `ExerciseAnswered` v3 sumó `selfGraded: true` (tarjetas), opcional: los payloads anteriores se leen tal cual.
- Los ids de objetivos y ejercicios se guardan sin territorio. Es seguro porque son únicos en todo el catálogo (regla 14 de `territory-format.md`).

### Proyecciones (cachés derivadas)

| Proyección             | Dueño        | Deriva de                                   |
| ---------------------- | ------------ | ------------------------------------------- |
| `ObjectiveMastery`     | `progress`   | todos los eventos del objetivo              |
| `Calibration`          | `progress`   | `confidence` vs `correct`                   |
| `ActiveMisconception`  | `progress`   | `misconceptionId` recientes                 |
| `PendingMirage`        | `progress`   | errores con confianza 3 sin corregir        |
| `ReviewCard` (FSRS)    | `review`     | `ExerciseAnswered` del objetivo             |
| `TerritoryView`        | `motivation` | contenido + `ObjectiveMastery` + `ReviewCard` |
| `Streak`               | `motivation` | `SessionCompleted`, `StreakPaused`          |

Reglas de las proyecciones de `progress` (constantes con nombre en su dominio):

- `ActiveMisconception`: un error típico detectado queda activo hasta un acierto posterior sin pistas del mismo objetivo.
- `PendingMirage` (espejismo): error con confianza 3; se corrige con un acierto posterior sin pistas del mismo objetivo.
- `Calibration`: tasa de aciertos por nivel de confianza y un puntaje `1 − Σ (nᵢ/N)·|aciertoᵢ − esperadoᵢ|` (error de calibración esperado), con aciertos esperados 1 → 40 %, 2 → 70 %, 3 → 95 %. Con menos de 20 respuestas devuelve `insufficient-data` (sin puntaje) y cuántas faltan. Detalle en `pedagogy.md`.
- `fading` no se guarda: lo calcula `review` combinando el nivel de `progress` con su retención FSRS y el umbral que define `progress` (`FADING_RETRIEVABILITY_THRESHOLD = 0,9`, igual a la retención objetivo de FSRS).

**Mapeo de respuestas a calificación FSRS** (en el dominio de `review`). Alimentan la tarjeta las respuestas en contexto `practice` o `review` y los aciertos del diagnóstico:

| Resultado                                       | Calificación FSRS |
| ----------------------------------------------- | ----------------- |
| Incorrecto                                      | `Again`           |
| Correcto con pistas                             | `Hard`            |
| Correcto sin pistas, confianza 1 o 2            | `Good`            |
| Correcto sin pistas, confianza 3                | `Easy`            |
| Tarjeta (autoevaluada) correcta                 | `Good`, nunca `Easy` |
| Diagnóstico: correcto sin pistas, confianza ≥ 2 | `Hard` (repaso pronto); el resto del diagnóstico no crea tarjeta |

### Tablas de IndexedDB (Dexie)

Una base por módulo: un módulo no puede usar la infraestructura de otro, y como las proyecciones se recalculan desde el diario no hace falta una transacción que cruce bases.

| Base             | Tabla          | Clave                 | Índices                          |
| ---------------- | -------------- | --------------------- | -------------------------------- |
| `atlas-progress` | `journal`      | `id`                  | `type`, `occurredAt`, `payload.objectiveId`, `synced` |
| `atlas-progress` | `mastery`      | `objectiveId`         | `level`                          |
| `atlas-progress` | `meta`         | `key`                 | —                                |
| `atlas-review`   | `reviewCards`  | `objectiveId`         | `due`                            |

- `synced` se guarda como `0` o `1`: IndexedDB no indexa booleanos.
- `reviewCards.state` es el estado interno de FSRS como JSON; el dominio de `review` lo trata como opaco.
- Cambiar el esquema de una base exige una versión nueva de Dexie, nunca editar una existente.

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
