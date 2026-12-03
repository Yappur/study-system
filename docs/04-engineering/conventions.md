# Convenciones de código

## TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.
- Prohibido `any`. Si hace falta, `unknown` + validación.
- Tipos con nombre para los identificadores (`ObjectiveId`, `ExerciseId`) mediante tipos de marca (branded types) definidos en `shared/kernel`.
- Funciones del dominio puras: sin `Date.now()`, sin `Math.random()`, sin I/O. El tiempo y el azar entran por los puertos `Clock` y `RandomSource`.
- Errores esperables se devuelven con `Result<T, E>`; las excepciones quedan para errores de programación.
- Preferir funciones y objetos planos. Las clases se usan solo cuando hay estado encapsulado con invariantes reales.
- Para importar desde `src/lib` se usa el alias `#lib/...` (SvelteKit 3 usa los *subpath imports* de Node, declarados en `imports` de `package.json`; ya no existe `$lib`). Se escribe sin extensión: `#lib/shared/kernel/result`. El mismo alias está en `paths` de `tsconfig.json` porque TypeScript no completa extensiones en los subpath imports.

## SOLID aplicado a este proyecto

| Principio | Cómo se aplica acá |
| --------- | ------------------ |
| **S** — Responsabilidad única | Un caso de uso por archivo. Un corrector por tipo de ejercicio. Un módulo por capacidad del producto. |
| **O** — Abierto/cerrado | Los tipos de ejercicio se registran en un mapa `type → checker`. Agregar un tipo es agregar un archivo y una línea en el registro, sin tocar los correctores existentes. Lo mismo para los tipos de evento y sus proyecciones. |
| **L** — Sustitución de Liskov | Los adaptadores de un puerto son intercambiables. Los tests de contrato que ya existen se mantienen; para adaptadores nuevos no se exigen. |
| **I** — Segregación de interfaces | Puertos chicos y específicos: `JournalWriter` y `JournalReader` en lugar de un `JournalRepository` gigante. |
| **D** — Inversión de dependencias | Los casos de uso reciben puertos por parámetro. Solo la raíz de composición conoce las implementaciones. |

## Forma de un caso de uso

```ts
// modules/practice/application/check-answer.use-case.ts
import type { Result } from '#lib/shared/kernel/result';
import type { ExerciseSource } from './ports/exercise-source.port';
import { checkerFor } from '../domain/checkers';
import type { Answer, CheckResult } from '../domain/answer';
import type { ExerciseId } from '../domain/exercise';

export interface CheckAnswerDeps {
  exercises: ExerciseSource;
}

export function makeCheckAnswer({ exercises }: CheckAnswerDeps) {
  return async function checkAnswer(
    exerciseId: ExerciseId,
    answer: Answer,
  ): Promise<Result<CheckResult, 'exercise-not-found'>> {
    const exercise = await exercises.get(exerciseId);
    if (!exercise) return { ok: false, error: 'exercise-not-found' };
    return { ok: true, value: checkerFor(exercise).check(exercise, answer) };
  };
}
```

Patrón: una función fábrica `makeX(deps)` que devuelve la función del caso de uso. Sin clases ni decoradores, y fácil de testear.

## Svelte

- Svelte 5 con **runes** (`$state`, `$derived`, `$effect`, `$props`). Prohibida la sintaxis de Svelte 4 (`export let`, `$:`, stores de `svelte/store` para estado nuevo).
- Los componentes no contienen reglas de negocio: llaman casos de uso y muestran resultados.
- El estado de UI compartido va en archivos `*.svelte.ts` dentro de la carpeta `ui/` del módulo.
- `$effect` solo para sincronizar con el exterior (DOM, APIs del navegador). Nunca para derivar estado: para eso está `$derived`.
- Accesibilidad: todo control interactivo se puede operar con teclado y tiene etiqueta. El mapa tiene una vista alternativa en lista.

### Errores frecuentes de la IA con Svelte 5 (revisar siempre)

| ❌ Incorrecto                                             | ✅ Correcto                                         |
| -------------------------------------------------------- | --------------------------------------------------- |
| `export let title`                                       | `let { title } = $props()`                          |
| `$: doble = n * 2`                                       | `let doble = $derived(n * 2)`                       |
| `on:click={fn}`                                          | `onclick={fn}`                                      |
| `createEventDispatcher()`                                | función recibida por props (`onAnswer`)             |
| `<slot />`                                               | `{@render children()}`                              |
| `$effect(() => { total = items.length })`                | `let total = $derived(items.length)`                |
| `$derived(() => calculo())` (guarda una función)         | `$derived.by(() => calculo())`                      |
| `let { paso } = sesion` sobre un `$state` (pierde reactividad) | usar `sesion.paso`                            |
| `$state(new Map())`                                      | `new SvelteMap()` de `svelte/reactivity`            |
| modificar una prop                                       | declararla con `$bindable()` o emitir un callback   |
| `{#each items as item}` en listas que cambian            | `{#each items as item (item.id)}`                   |
| runes en un archivo `.ts`                                | renombrar a `.svelte.ts`                            |
| `window`, `localStorage` o Dexie en el nivel superior del script | dentro de `onMount`, `$effect` o `if (browser)` |
| estado global en un módulo de servidor                   | estado por request en `event.locals`                |

Herramientas: `svelte-check` (en `pnpm check`) y el MCP oficial de Svelte con `svelte-autofixer`, una sola vez al final de cada bloque (no por componente).

### Tailwind

- Los tokens de diseño (colores, tipografía, radios) se definen una sola vez en `@theme` dentro de `shared/styles/app.css`. Prohibido usar colores arbitrarios (`bg-[#123456]`) en componentes.
- Si una combinación de clases se repite en 3 o más lugares, se convierte en un componente de `shared/ui/`, no en `@apply`.

## Servidor

- Los `+server.ts` y `+page.server.ts` validan la entrada con Valibot, llaman un caso de uso y devuelven la respuesta. Nada más.
- Todo archivo que use credenciales o la base de datos termina en `.server.ts` o vive en un `+server.ts` / `+page.server.ts`.

## Cuándo NO abstraer

Para evitar la sobreingeniería:

- **No** crees un puerto para algo que no tiene efectos (cálculos puros van directo al dominio).
- **No** crees una interfaz con una sola implementación, salvo que sea un puerto hacia infraestructura (IndexedDB, red, IA, reloj, azar).
- **No** agregues un patrón (factory abstracta, mediator, bus de eventos genérico, CQRS) sin un problema concreto que lo exija.
- **No** construyas un sistema de internacionalización. `shared/i18n/es.ts` es un objeto plano de textos (sin funciones, plurales ni detección de idioma) para los que se repiten; un texto corto de un solo uso va directo en su componente.
- **No** generalices al segundo caso. Generalizá al tercero.
- **No** agregues configuración «por si acaso». Las constantes con nombre en el dominio alcanzan.
- **No** crees un módulo nuevo sin actualizar `docs/01-product/modules.md`.

## Tests

Lo justo y necesario para que funcione y no se rompa.

**Obligatorios**

- Reglas del dominio que deciden el aprendizaje: escalera de dominio, calibración, mapeo a FSRS, correctores de ejercicios y planificador de sesión.
- Reglas de validación de contenido.
- End-to-end solo de los flujos críticos: sesión completa, diagnóstico inicial y funcionamiento offline (Playwright). Se corren solo si el cambio toca una pantalla o un flujo cubierto por ellos.

**Opcionales**

- Casos de uso simples que solo pasan datos de un lado a otro.

**No se exigen**

- Tests de contrato para adaptadores nuevos (los existentes se quedan).
- Tests de componentes.
- Tests de cada capa.
- Escribir el test antes que el código.

Reglas para los que se escriben:

- Los tests de dominio no usan mocks: si necesitás un mock en el dominio, el dominio tiene una dependencia que no debería tener.
- Nombres de test en español, describiendo comportamiento: `it('marca espejismo cuando falla con confianza 3')`.

## Ramas, commits y formato

- Los agentes no crean ramas ni hacen commits ni merges: trabajan sobre la rama actual y dejan los cambios sin commitear. Los commits los hace el dueño del proyecto.
- Formato de los commits: Conventional Commits en inglés (`feat(practice): add numeric checker`). El alcance es el módulo (`knowledge`, `practice`, ...), `shared` (todo lo de `src/lib/shared/`), `content`, `docs` o `infra`.
- No se convierten finales de línea ni se reformatean archivos que no se tocaron: el formateo automático se aplica solo a los archivos editados.
