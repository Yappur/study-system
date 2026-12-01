# Guía de lectura — Fase 1, núcleo de aprendizaje

Esta guía recorre el núcleo que se construyó en la Fase 1 (bloque B): los módulos `knowledge`, `practice`, `progress` y `review`, sin interfaz. Cada parada dice qué archivos abrir, qué hacen, qué concepto aparece y termina con tres preguntas. Si podés responderlas sin mirar el código, entendiste esa parte.

Tiempo estimado: 3 a 4 horas, con el editor abierto al lado. Conviene correr `pnpm test` antes y tenerlo en modo `pnpm test:watch` mientras leés: cada test es un ejemplo ejecutable de una regla.

---

## 1. La forma que se repite en los cuatro módulos

**Archivos:** cualquier módulo, por ejemplo `src/lib/modules/review/` completo, y su `index.ts`.

Cada módulo tiene las mismas carpetas, en el mismo orden de dependencia:

```
domain/          reglas puras (sin red, sin base, sin fecha actual)
application/     casos de uso makeX(deps) + ports/ (interfaces hacia afuera)
infrastructure/  adaptadores: memoria (tests) y reales (Dexie, ts-fsrs, fetch)
__tests__/       domain/, application/, infrastructure/ (contratos)
index.ts         lo único que otros módulos pueden importar
```

- Un **caso de uso** es una función fábrica: `makeGetDueObjectives({ cards })` recibe sus dependencias y devuelve la función que se usa. Sin clases ni contenedores.
- Un **puerto** es una interfaz chica que el caso de uso necesita (`ReviewCardStore`, `Scheduler`). La aplicación la define; la infraestructura la implementa.
- Cada puerto tiene **dos adaptadores** (memoria y real) y **un contrato** compartido: un archivo `*.contract.ts` con tests que corren los dos.
- Los adaptadores **no** se exportan en `index.ts`: solo la raíz de composición los arma (`src/lib/composition/`).

**Concepto — sustitución de Liskov con tests de contrato.** Si el adaptador en memoria y el de Dexie pasan los mismos tests, los casos de uso no pueden notar cuál reciben. Por eso los tests de casos de uso usan memoria (rápidos y deterministas) y nadie pierde confianza.

**Preguntas**
1. ¿Por qué el `index.ts` de `progress` exporta `makeRecordEvent` pero no `makeDexieJournalStore`?
2. Abrí `review/__tests__/infrastructure/schedulers.test.ts`. ¿Qué garantiza que `MemoryScheduler` sea un buen reemplazo de ts-fsrs en los tests de casos de uso?
3. ¿Qué tendrías que escribir para agregar un adaptador `localStorage` del diario y cómo sabrías que funciona?

---

## 2. `knowledge`: el grafo de prerrequisitos

**Archivos, en este orden:** `knowledge/domain/objective-ref.ts`, `prerequisite-graph.ts`, `neighborhood.ts`, `objective-details.ts` y `__tests__/domain/prerequisite-graph.test.ts` (el comentario de `__tests__/fixtures.ts` dibuja el grafo de prueba).

- `unlockedObjectives(territorio, solid, territoriosConocidos)`: un objetivo se desbloquea cuando todos sus prerrequisitos **obligatorios** están en el conjunto `solid`. `knowledge` no sabe qué es «solid»: recibe el conjunto ya armado (la regla de la escalera es de `progress`).
- Un prerrequisito de un territorio que no está en el catálogo **se ignora** (si bloqueara, el objetivo quedaría cerrado para siempre). Un objetivo `deprecated` tampoco bloquea.
- `pathTo` hace un recorrido en profundidad en **postorden**: un objetivo entra a la lista recién después de todos sus prerrequisitos. Eso es un orden topológico.
- `neighborhood` recorre en **anchura** (BFS) relaciones y prerrequisitos en ambos sentidos, con distancia por capa.

**Concepto — orden topológico.** En un grafo acíclico, ordenar los nodos para que cada flecha vaya «de izquierda a derecha». Es exactamente «qué estudiar antes». Funciona solo porque el validador (regla 4) garantiza que no hay ciclos.

**Preguntas**
1. En el test «con rombos», `sumar` es prerrequisito de dos objetivos. ¿Por qué aparece una sola vez en el camino y siempre primero?
2. ¿Por qué `parseObjectiveRef('algebra:despejar')` alcanza con `despejar` para buscar el dominio del usuario? (Pista: regla 14.)
3. ¿Qué cambiaría si los prerrequisitos `recommended` también bloquearan?

---

## 3. `knowledge`: casos de uso, caché y contenido estático

**Archivos:** `knowledge/application/content-library.ts`, `get-objective.use-case.ts`, `infrastructure/static-content-source.ts` y `__tests__/infrastructure/static-content-source.test.ts`.

- `ContentLibrary` es el punto común de los casos de uso: filtra por estado visible (la composición decide: `published` en producción) y **memoriza** las promesas de carga, así consultar el grafo diez veces lee el territorio una sola.
- Si una lectura falla, **no** se memoriza: el siguiente intento puede tener red.
- `StaticContentSource` recibe `fetch` por parámetro. En el test se reemplaza por un `fakeFetch` que sirve un `Map` de archivos: así se prueba sin servidor.
- Errores esperables como valores (`Result`): `not-found`, `unavailable` (sin red), `invalid` (archivo roto).

**Concepto — memoizar promesas, no resultados.** Si dos casos de uso piden el mismo territorio al mismo tiempo, los dos reciben **la misma promesa**: hay una sola descarga aunque la primera todavía no haya terminado.

**Preguntas**
1. ¿Por qué `getObjective` recorre todos los territorios visibles en lugar de recibir el `territoryId`?
2. ¿Qué pasa si el usuario abre la app sin red y el service worker todavía no guardó el contenido? Seguí el error desde `fetch` hasta el caso de uso.
3. ¿Por qué `StaticContentSource` no valida el territorio completo con Valibot?

---

## 4. `practice`: correctores deterministas

**Archivos, en este orden:** `practice/domain/exercise.ts`, `answer.ts`, `checkers/checker.ts`, `checkers/*.checker.ts`, `checkers/index.ts`, `check-answer.ts`, `parse-number.ts`, `normalize-text.ts`, y `__tests__/domain/check-answer.test.ts`.

- `exercise.ts` declara **sus propios** tipos de ejercicio. El dominio de `practice` no puede importar los de `knowledge`; el adaptador `knowledge-exercise-source.ts` asigna los ejercicios publicados a esos tipos, y si alguna vez dejaran de coincidir, **no compila**.
- `checkers/index.ts` es un **registro** `tipo → corrector`. Agregar un tipo es un archivo nuevo y una línea; los correctores existentes no se tocan.
- `checkAnswer` devuelve `{ correct, misconceptionId?, feedback }`. El feedback dice si se reconoció un error típico, con su corrección.
- Numérico: coma o punto decimal, error **relativo** ≤ tolerancia (absoluto si la respuesta es 0), y las respuestas incorrectas típicas se reconocen con la misma tolerancia.

**Concepto — patrón estrategia con registro (abierto/cerrado).** En vez de un `switch` gigante, cada tipo trae su función. El único lugar donde TypeScript necesita ayuda es `runChecker`: comprueba en tiempo de ejecución que la respuesta es del mismo tipo que el ejercicio, y después hace una conversión de tipos justificada en un comentario.

**Concepto — la IA nunca corrige.** Todo es comparación exacta o numérica (regla 6 de `AGENTS.md`). Por eso `checkAnswer` es síncrono y tarda microsegundos (presupuesto: ≤ 50 ms).

**Preguntas**
1. ¿Por qué `parseNumber('1.234,5')` devuelve `null` en lugar de `1234.5`?
2. Un ejercicio numérico se presenta sin variante. ¿Por qué eso lanza una excepción y no devuelve `{ correct: false }`?
3. ¿Qué archivos tocarías para agregar un tipo `multiple_choice` (varias opciones correctas)?

---

## 5. `practice`: pistas y elección de ejercicios

**Archivos:** `practice/domain/hint-ladder.ts`, `exercise-picker.ts`, `application/pick-exercise.use-case.ts`, `infrastructure/knowledge-exercise-source.ts`.

- `pickExercise` filtra por contexto (`pretest`, `practice`, `review`, `challenge`), evita los excluidos y elige al azar con un `RandomSource` (con semilla en los tests). Si todo está excluido, **repite** antes que dejar sin práctica.
- En un numérico elige además una **variante**: en un repaso el mismo ejercicio aparece con otros números.
- El caso de uso arma un `PracticeItem`: ejercicio + variante + errores típicos del objetivo + checklist (solo si es de explicación). Con eso la UI puede corregir y dar feedback sin volver a consultar nada.

**Concepto — el azar entra por un puerto.** El dominio nunca llama a `Math.random()`. Con `seededRandomSource(3)` dos ejecuciones eligen lo mismo, y un test puede afirmar exactamente qué salió.

**Preguntas**
1. ¿Qué principio de `pedagogy.md` justifica que `pickExercise` acepte `exclude`?
2. ¿Por qué las pistas de un numérico salen de la variante y no del ejercicio?
3. ¿Por qué `checkAnswer` y `getNextHint` se exportan directo del dominio y `pickExercise` necesita un caso de uso?

---

## 6. `progress`: el diario de eventos

**Archivos, en este orden:** `progress/domain/journal-event.ts`, `application/ports/journal-store.port.ts`, `application/record-event.use-case.ts`, `application/event-feed.ts`.

- Siete tipos de evento (`data-model.md`). `ExerciseAnswered` lleva `sessionId` (decisión de esta fase).
- Quien registra entrega solo `{ type, payload }`: `recordEvent` pone el id (UUIDv7), el momento (`Clock`) y la versión del esquema.
- Después de guardar, `recordEvent` recalcula la maestría **solo del objetivo afectado** (incremental) y avisa a los suscriptores en orden. Al volver, todo está al día.
- `JournalWriter` y `JournalReader` están separados: quien solo consulta no puede escribir.
- `chronological` ordena por id: los UUIDv7 empiezan por el instante, así que ordenar el texto es ordenar por tiempo, también entre dispositivos.

**Concepto — event sourcing.** El estado del usuario no se guarda: se **deriva** de una lista de hechos que nunca cambian. Cambiar una regla de la escalera no exige migrar datos: se llama a `rebuildProjections()` y listo.

**Concepto — suscripción tipada, no bus genérico.** `EventFeed` solo publica eventos del diario ya guardados, con su tipo. `review` se suscribe con `applyAnswer`; no hay eventos «de cualquier cosa» circulando.

**Preguntas**
1. ¿Por qué `append` tiene que ser idempotente? Pensá en la sincronización de la Fase 2.
2. ¿Qué pasaría con «2 aciertos en sesiones distintas» si `ExerciseAnswered` no tuviera `sessionId` y el usuario estudiara en el celular y en la computadora el mismo día?
3. Si mañana cambia el payload de `GoalSet`, ¿qué hay que hacer con `CURRENT_SCHEMA_VERSION` y con los eventos viejos?

---

## 7. `progress`: escalera de dominio, espejismos y calibración

**Archivos:** `progress/domain/mastery.ts`, `mirage.ts`, `active-misconceptions.ts`, `calibration.ts` y sus tests en `__tests__/domain/`.

- `computeMastery` recorre los eventos del objetivo en orden y prende banderas: introducido, practicado, sesiones con acierto limpio, explicación aprobada, repaso tardío. El nivel sale de esas banderas. **Nunca baja**.
- Los umbrales son constantes con nombre: `SOLID_CORRECT_ANSWERS = 2`, `MASTERY_REVIEW_DELAY_DAYS = 7`, `FADING_RETRIEVABILITY_THRESHOLD = 0.9`.
- Si el objetivo no tiene `explainChecklist`, `mastered` no exige explicación. Si el contenido no se puede leer, se exige igual (`explanation-requirement.ts`): mejor demorar un `mastered` que regalarlo.
- **Espejismo**: error con confianza 3. Queda pendiente hasta un acierto posterior sin pistas del mismo objetivo.
- **Calibración**: para cada confianza, cuánto se acierta contra cuánto «promete» (1 → 40 %, 2 → 70 %, 3 → 95 %). El puntaje es 1 menos el desvío medio ponderado, y solo existe desde 20 respuestas: antes la proyección dice «datos insuficientes». Dudar y fallar está **bien** calibrado.

**Concepto — proyección.** Una función pura `eventos → estado`. Se puede guardar como caché (`mastery`) o calcular al vuelo (calibración, espejismos): depende de cuánto cuesta y de cuán seguido se lee.

**Preguntas**
1. El usuario acierta dos veces en la misma sesión, una con pista. ¿En qué nivel queda y por qué?
2. ¿Por qué la calibración no usa el puntaje de Brier (que también premia acertar)?
3. `fading` está en la escalera de `pedagogy.md` pero no en `MasteryLevel`. ¿Por qué no es un nivel?

---

## 8. `review`: FSRS detrás de un puerto

**Archivos, en este orden:** `review/domain/rating.ts`, `review-card.ts`, `due-queue.ts`, `forecast.ts`, `application/ports/scheduler.port.ts`, `application/apply-answer.use-case.ts`, `infrastructure/ts-fsrs-scheduler.ts`, `infrastructure/memory-scheduler.ts`.

- `ratingFor` es la tabla de `data-model.md`: incorrecto → Again, con pistas → Hard, sin pistas → Good o Easy según la confianza. Solo cuentan las respuestas de `practice` y `review`.
- La tarjeta guarda el estado de FSRS como **JSON opaco** (`state`): el dominio no sabe qué hay adentro. Solo el adaptador lo interpreta.
- `applyAnswer` es un suscriptor del diario. Guarda `lastEventId` y no aplica un evento igual o más viejo: así no se duplica nada aunque llegue dos veces.
- El adaptador de ts-fsrs apaga el **fuzz** (azar en los intervalos) y fija el `cardId`: reconstruir desde el diario tiene que dar lo mismo que aplicar de a uno.
- ts-fsrs se importa con `await import('ts-fsrs')`: queda en otro chunk y no suma al JS inicial (ADR 0005).
- `getFadingObjectives` vive en `review` porque cruza el nivel (de `progress`) con la retención (de `review`), pero usa `isFading` de `progress`: la regla está en un solo lugar.

**Concepto — dependencia en una sola dirección.** `review` puede usar `progress`, nunca al revés. Por eso `progress` no puede calcular `fading` aunque la regla sea suya: le falta la retención. La solución es exportar la regla pura y que la aplique quien tiene los dos datos.

**Preguntas**
1. ¿Por qué el estado de la tarjeta es `Record<string, unknown>` y no el tipo `Card` de ts-fsrs?
2. Un evento viejo llega tarde por sincronización. ¿Qué hace `applyAnswer` y qué hay que llamar para que la tarjeta quede bien?
3. ¿Qué tendrían que cumplir `DESIRED_RETENTION` y `FADING_RETRIEVABILITY_THRESHOLD` para que «se desvanece» signifique «le toca repaso»?

---

## 9. Todo junto: la composición de pruebas

**Archivos:** `src/lib/composition/testing.ts` y `src/lib/composition/__tests__/learning-core.test.ts`.

- `createTestCore` arma los cuatro módulos a mano, con adaptadores en memoria, reloj que se adelanta con `advanceDays` y azar con semilla. Es lo que hará `composition/browser.ts` en el bloque C, pero con Dexie y ts-fsrs.
- Ahí se ve la única conexión entre módulos que no es una llamada directa: `feed.subscribe(makeApplyAnswer(...))`.
- La función `study` del test imita lo que hará la sesión de estudio: elegir (`practice`), corregir (`practice`), registrar (`progress`). `review` se entera solo.
- El último test reconstruye las proyecciones desde el diario y comprueba que dan lo mismo que las incrementales: es la garantía de ADR 0001.

**Concepto — raíz de composición.** Es el único lugar que conoce las implementaciones concretas. Cambiar Dexie por otra cosa es cambiar este archivo (y su par de producción), nada más.

**Preguntas**
1. ¿Por qué el test usa `MemoryScheduler` y no ts-fsrs? ¿Qué se pierde y qué se gana?
2. Seguí una respuesta desde `study(...)` hasta que cambia el resultado de `getDueObjectives`. ¿Por qué archivos pasa?
3. ¿Qué tendría que cambiar en `testing.ts` para simular un usuario con la app en producción (solo territorios `published`)?

---

## Siguiente paso

El núcleo funciona completo sin interfaz. El bloque C arma la app: `composition/browser.ts` con Dexie y ts-fsrs, el módulo `study` (planificador de sesión: reclamar con espejismos primero, sondear, aprender, desafío mixto) y la UI de `practice`. Ahí también se mide el bundle real de la ruta de estudio contra el presupuesto (ADR 0005).
