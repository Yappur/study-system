# Módulos funcionales

El sistema se divide en **8 módulos**. Cada uno tiene una responsabilidad única, sus propios datos y una API pública (`index.ts`). Ningún módulo accede a los datos internos de otro.

## Mapa de dependencias

```
                 ┌────────────┐
                 │ knowledge  │  ← no depende de nadie
                 └─────┬──────┘
          ┌────────────┼─────────────┐
          ▼            ▼             ▼
     ┌─────────┐  ┌──────────┐  ┌─────────┐
     │practice │  │ progress │  │ assist  │
     └────┬────┘  └────┬─────┘  └─────────┘
          │            ▼
          │       ┌──────────┐
          │       │  review  │
          │       └────┬─────┘
          ▼            ▼
     ┌──────────────────────┐     ┌────────────┐
     │        study         │     │ motivation │ ← solo lee knowledge, progress y review
     └──────────────────────┘     └────────────┘
                                  ┌────────────┐
                                  │  account   │ ← sincroniza el diario de progress
                                  └────────────┘
```

Las flechas indican «puede usar la API pública de». Están prohibidos los ciclos. `pnpm check` verifica estas reglas con dependency-cruiser.

## Módulos

### `knowledge` — el mapa

- **Responsabilidad:** cargar y consultar el contenido publicado: territorios, conceptos, objetivos, prerrequisitos y relaciones.
- **Es dueño de:** el grafo de prerrequisitos y sus consultas (objetivos desbloqueados, camino hasta un objetivo, vecindario de un concepto).
- **Expone:** `getTerritory`, `listTerritories`, `getObjective(objectiveId)` (con su concepto, ejercicios y errores típicos), `getUnlockedObjectives(territoryId, solid)`, `getPathTo(objectiveId)`, `getRequiredGraph(territoryId)` (prerrequisitos obligatorios internos, para el diagnóstico), `getNeighborhood(territoryId, conceptId, depth)`.
- **Visibilidad:** la raíz de composición decide qué estados de territorio se ven (`published` en producción; todos en desarrollo).
- **No hace:** guardar progreso ni saber qué sabe el usuario. Recibe el dominio como parámetro cuando lo necesita (el conjunto de objetivos que están al menos en `solid`).
- **Es de solo lectura.**

### `practice` — los ejercicios

- **Responsabilidad:** presentar y corregir ejercicios de forma determinista, entregar pistas y diagnosticar errores típicos.
- **Es dueño de:** los tipos de ejercicio y sus correctores (uno por tipo, registrados en un mapa: agregar un tipo no modifica los existentes).
- **Expone:** `pickExercise(objectiveId, { exclude, context }) → PracticeItem`, `checkAnswer(item, answer) → { correct, misconceptionId?, feedback }`, `getNextHint(item, hintsUsed)`. `checkAnswer` y `getNextHint` son funciones puras y síncronas.
- **Tipos propios:** su dominio declara la forma de los ejercicios que corrige; el adaptador que los lee de `knowledge` garantiza en compilación que coincide con el contenido publicado.
- **No hace:** decidir qué ejercicio toca en la sesión (eso es `study`) ni registrar el resultado (eso es `progress`).

### `progress` — el diario del usuario

- **Responsabilidad:** ser la **única fuente de verdad** del usuario. Guarda eventos inmutables y calcula proyecciones.
- **Es dueño de:** el diario de eventos y las proyecciones de dominio por objetivo, calibración y errores típicos detectados.
- **Expone:** `record(event)`, `subscribe(listener)`, `getMastery(objectiveId)`, `getMasteryMap()`, `getCalibration(range?)`, `getActiveMisconceptions()`, `getPendingMirages()`, `readJournal(since)`, `rebuildProjections()`, `preferences` (preferencias locales como el compañero, en la tabla `meta`: no son eventos ni se sincronizan, ADR 0006), y las reglas puras `isAtLeast(level, min)` e `isFading(level, retrievability)`.
- **Usa:** `knowledge`, solo para saber si un objetivo exige explicación para llegar a `mastered` (si tiene `explainChecklist`).
- **No hace:** agendar repasos ni nada visual.

### `review` — el repaso espaciado

- **Responsabilidad:** decidir qué objetivos repasar y cuándo, usando FSRS.
- **Es dueño de:** el estado FSRS de cada objetivo, derivado de los eventos `ExerciseAnswered` en contexto de repaso o práctica.
- **Expone:** `getDueObjectives(now)`, `getRetrievability(objectiveId, now)`, `getForecast(now, days)`, `getFadingObjectives(now)`, `applyAnswer(event)` (suscriptor del diario) y `rebuildCards()`.
- **`fading`:** lo calcula `review` porque combina el nivel de `progress` con su retención; la regla y el umbral son de `progress` (`isFading`).
- **No hace:** elegir el ejercicio concreto ni mostrar nada.
- **Detalle:** FSRS queda envuelto detrás de un puerto `Scheduler`; el dominio no conoce la librería.

### `study` — la sesión de estudio

- **Responsabilidad:** orquestar una sesión: qué se repasa, qué se aprende y en qué orden. Es el módulo central de la experiencia, pero casi todo su código es de capa `application`.
- **Es dueño de:** el planificador de sesiones (determinista), el flujo paso a paso y el diagnóstico inicial adaptativo.
- **Expone:** `planSession({ minutes, goal })`, `startSession`, `prepareStep`, `submitStep`, `finishSession`, `diagnostic` (`startDiagnostic`, `nextQuestion`, `submitAnswer`), los componentes `DiagnosticOffer` y `DiagnosticView`, y el componente `StudySessionView` (recibe de la ruta lo que es de otros módulos: «Preguntar a tu IA» y el mapa del resumen).
- **Usa:** `knowledge`, `practice`, `progress`, `review`.

### `motivation` — la capa de juego

- **Responsabilidad:** traducir el progreso real a una experiencia de exploración: el mapa con niebla, conquista y erosión, la racha y los logros.
- **Es dueño de:** las reglas visuales y de racha. **Nada de lo que hace modifica el aprendizaje.**
- **Expone:** `getTerritoryView(territoryId)` (zonas por concepto, en una grilla hexagonal), `getStreak()` y los componentes `Welcome`, `Archipelago` (la bienvenida y el archipiélago se filtran por categoría y texto), `TerritoryExplorer`, `HexMap`, `ExpeditionPanel`, `StreakBadge`, `CompanionPicker` y `CompanionView` (el compañero en 3D, cargado con `import()`). Los logros llegan más adelante.
- **Usa (solo lectura):** `knowledge`, `progress`, `review`.
- **Regla de oro:** si borrás este módulo, el sistema de aprendizaje sigue funcionando completo.

### `assist` — la IA opcional

- **Responsabilidad:** ofrecer mejoras con IA cuando estén disponibles, sin que nada dependa de ellas.
- **Es dueño de:** la detección de capacidades y los adaptadores (IA integrada del navegador, traspaso de contexto a un chat externo).
- **Expone:** `getCapabilities()`, `rephraseExplanation(...)`, `buildHandoffPrompt(context)`.
- **No hace:** corregir respuestas ni decidir dominio.

### `account` — identidad y sincronización

- **Responsabilidad:** cuenta opcional y sincronización del diario entre dispositivos.
- **Es dueño de:** autenticación, cola de envío y cursor de sincronización.
- **Expone:** `signIn`, `signOut`, `getSession`, `syncNow`.
- **Regla:** la app se usa sin cuenta. Crear una cuenta sube el diario local existente.

## Flujos principales

### Sesión diaria (flujo central)

1. El usuario toca «Explorar hoy»: la sesión usa la duración predeterminada y el territorio elegido en la bienvenida (el último `GoalSet`), sin nada para configurar (ux.md).
2. `study.planSession` arma el plan:
   1. **Reclamar:** objetivos vencidos según `review`, con los espejismos primero. Tope del 50 % del tiempo.
   2. **Sondear:** si hay tiempo, el próximo objetivo desbloqueado de la ruta activa recibe 2 o 3 preguntas de pretest.
   3. **Aprender:** explicación por niveles, práctica guiada con pistas y explicación libre si corresponde.
   Ninguna pregunta se repite en la sesión: si un objetivo no tiene más ejercicios, el paso se saltea.
   4. **Desafío mixto:** 3 a 5 ejercicios intercalados de objetivos ya practicados.
3. Cada respuesta pasa por `practice.checkAnswer` y se registra con `progress.record`.
4. Al terminar se muestra un resumen: qué cambió en el mapa, calibración de la sesión y próximo repaso.

### Diagnóstico inicial

1. Con el territorio sin evidencia, el inicio ofrece «¿Ya sabés algo de esto?» (ux.md → «7. Diagnóstico inicial»).
2. `study.diagnostic` recorre el grafo de `knowledge.getRequiredGraph` con el algoritmo de su dominio (pedagogy.md → «Diagnóstico inicial») y pide ejercicios a `practice`.
3. Cada respuesta se registra como `ExerciseAnswered` con contexto `diagnostic`; los prerrequisitos que un acierto supone, como `ObjectiveIntroduced` con `via: diagnostic`. `review` agenda pronto los aciertos.

### Explorar el mapa

1. El inicio muestra el mapa del territorio elegido; cada concepto es una zona.
2. `motivation.getTerritoryView` combina la estructura de `knowledge` con el dominio de `progress` y la retención de `review`.
3. Al tocar una zona se ve su nombre, su estado y qué zonas necesita. Fijar una zona como destino («Ir hacia acá») queda para más adelante.

### Seguir con tu IA (opcional)

1. En cualquier respuesta o explicación, el usuario toca «Preguntar a tu IA».
2. `assist.buildHandoffPrompt` arma un prompt con el objetivo, el error detectado y la instrucción de guiar sin dar la respuesta.
3. El prompt se copia y se abre el chat elegido. Nada vuelve automáticamente a la app.
