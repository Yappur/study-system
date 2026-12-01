# Guía de lectura — Fase 0

Esta guía recorre lo que se construyó en la Fase 0 en el orden en que conviene leerlo. Cada parada dice qué archivos abrir, qué hacen, qué concepto aparece y termina con tres preguntas. Si podés responderlas sin mirar el código, entendiste esa parte.

Tiempo estimado: 2 a 3 horas, con el editor abierto al lado.

---

## 1. Cómo se arranca y se verifica el proyecto

**Archivos:** `package.json`, `pnpm-workspace.yaml`, `.gitattributes`

- `package.json` tiene los scripts (`dev`, `check`, `test`, `test:e2e`, `content:validate`, `content:build`) y el campo `imports`, que define el alias `#lib/*` → `./src/lib/*`.
- `pnpm check` encadena cinco verificaciones: `svelte-kit sync` (genera tipos de las rutas), `svelte-check` (tipos de TS y Svelte), `tsc` sobre el service worker, `biome check` (formato y lint) y `depcruise` (arquitectura). Si cualquiera falla, se corta.
- `.gitattributes` fuerza finales de línea LF: en Windows Git convierte a CRLF y Biome lo marcaría como error.

**Concepto — subpath imports de Node.** `#lib/...` no es magia de SvelteKit: es una función estándar de Node. Por eso tsx, Vitest y dependency-cruiser lo entienden sin configuración. El `#` inicial es obligatorio y lo distingue de un paquete de npm.

**Preguntas**
1. ¿Por qué `pnpm check` corre `tsc` sobre `src/service-worker` aparte, en lugar de dejarlo a `svelte-check`?
2. Si escribís `import { ok } from '#lib/shared/kernel/result'`, ¿a qué archivo llega y quién lo resuelve en cada herramienta?
3. ¿Qué pasaría en un `git diff` si se borrara `.gitattributes` y editaras un archivo en Windows?

---

## 2. TypeScript estricto

**Archivos:** `tsconfig.json`, `src/service-worker/tsconfig.json`

- `extends: "$app/tsconfig"` hereda la configuración que genera SvelteKit (incluidos los tipos de las rutas).
- `strict`, `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes` son las tres opciones de `conventions.md`.
- `paths` repite el alias `#lib/*` porque TypeScript no completa la extensión `.ts` en los subpath imports.

**Concepto — `noUncheckedIndexedAccess`.** Con esta opción, `lista[0]` tiene tipo `T | undefined`, no `T`. Te obliga a pensar qué pasa si la lista está vacía:

```ts
const nombres = ['Ana'];
const primero = nombres[0];   // string | undefined
primero.toUpperCase();        // ❌ error: puede ser undefined
primero?.toUpperCase();       // ✅
```

**Concepto — `exactOptionalPropertyTypes`.** `{ unit?: string }` significa «puede no estar», no «puede valer `undefined`». Escribir `{ unit: undefined }` es un error.

**Preguntas**
1. ¿Por qué el service worker tiene su propio `tsconfig.json` y el raíz lo excluye?
2. Con `noUncheckedIndexedAccess`, ¿qué tipo tiene `mapa.get('x')` si `mapa` es un `Map<string, number>`? ¿Cambia algo respecto de un array?
3. ¿Qué diferencia hay entre `{ a?: number }` y `{ a: number | undefined }` con `exactOptionalPropertyTypes` activado?

---

## 3. Las reglas de arquitectura como código

**Archivos:** `.dependency-cruiser.cjs`, `docs/02-architecture/architecture.md` (sección «Excepciones»)

- Cada regla de `architecture.md` y `modules.md` es un objeto `{ from, to }` con expresiones regulares sobre rutas de archivo. Si existe un import que cumple `from` y `to`, `pnpm check` falla.
- `allowedModuleDeps` es la tabla de flechas de `modules.md` escrita en código: `study` puede usar `knowledge`, `practice`, `progress` y `review`; `knowledge` no puede usar a nadie.
- `$1` en `pathNot` reutiliza lo que capturó el paréntesis de `from`: así «el mismo módulo» se expresa sin escribir una regla por módulo.

**Concepto — Clean Architecture y regla de dependencias.** Las flechas siempre apuntan hacia adentro: `ui → application → domain`. El dominio no sabe que existen Svelte, Dexie ni la red. Por eso se puede testear sin navegador y cambiar de framework sin tocarlo.

**Concepto — encapsulamiento de módulos.** El `index.ts` de cada módulo es su «puerta». Lo que no se exporta ahí es privado, aunque técnicamente se pueda importar: dependency-cruiser es quien lo hace cumplir.

**Preguntas**
1. Si en `review/application/` importás `#lib/modules/progress/domain/journal-event`, ¿qué reglas fallan y por qué?
2. ¿Por qué `composition/` tiene permiso para importar internos de los módulos y las rutas no?
3. Valibot está permitido en `knowledge/domain` pero no en `practice/domain`. ¿Qué argumento justifica esa excepción y dónde está escrito?

---

## 4. Los módulos vacíos

**Archivos:** `src/lib/modules/*/index.ts`

Ocho archivos con `export {};`. Existen para que la estructura y las reglas de dependencias estén vigentes desde el día uno. No hay carpetas `domain/`, `application/`, etc. vacías: se crean cuando hay algo que poner (`project-structure.md` prohíbe carpetas vacías por simetría). La excepción es `knowledge/domain/`, que ya tiene el esquema del territorio.

**Concepto — `export {}`.** Un archivo `.ts` sin ningún `import` ni `export` es un *script*, no un *módulo*: sus declaraciones serían globales. `export {}` lo convierte en módulo sin exportar nada.

**Preguntas**
1. ¿Qué módulos puede importar `motivation` y por qué ninguno puede importar a `motivation`?
2. Si mañana `practice` necesita algo de `progress`, ¿qué hacés según `workflow.md`?
3. ¿Por qué no se crearon `practice/domain/` ni `practice/application/` vacías?

---

## 5. El kernel compartido

**Archivos, en este orden:** `src/lib/shared/kernel/result.ts`, `brand.ts`, `ids.ts`, `clock.ts`, `random-source.ts`, `id-generator.ts` y sus tests en `__tests__/`.

- **`Result<T, E>`**: un error esperable (por ejemplo «ejercicio no encontrado») se devuelve como valor, no se lanza. El compilador te obliga a mirar `ok` antes de usar `value`.
- **`Brand<T, B>`**: un `ObjectiveId` es un string, pero TypeScript no deja pasar un `ExerciseId` donde se espera un `ObjectiveId`.
- **`Clock` y `RandomSource`**: interfaces (puertos) para el tiempo y el azar. El dominio nunca llama a `Date.now()` ni a `Math.random()`: los recibe. En los tests se usan `fixedClock` y `seededRandomSource`, que siempre dan lo mismo.
- **`uuidV7Generator`**: genera ids que se ordenan por tiempo. Tiene un contador para que dos ids del mismo milisegundo también queden en orden, y nunca retrocede aunque el reloj del dispositivo vuelva atrás.

**Concepto — tipos con marca.**

```ts
type ObjectiveId = Brand<string, 'ObjectiveId'>;
type ExerciseId = Brand<string, 'ExerciseId'>;

function getMastery(id: ObjectiveId) { /* … */ }

const exerciseId = 'cateto-seno-01' as ExerciseId;
getMastery(exerciseId); // ❌ error de tipos, aunque los dos sean strings
```

**Concepto — puerto + inyección.** «Inyectar» es solo pasar por parámetro. `uuidV7Generator(clock, random)` no sabe si el reloj es real o de mentira, y eso lo hace testeable.

**Preguntas**
1. ¿Qué gana `progress` con que los ids de sus eventos sean UUIDv7 y no UUIDv4? (Pista: `data-model.md`, sincronización.)
2. ¿Por qué `fixedClock` devuelve un `Date` nuevo en cada llamada en lugar de siempre el mismo objeto?
3. En `brand.ts`, `brand` se declara con `declare const`. ¿Existe ese símbolo cuando el código corre? ¿Qué consecuencia tiene para el JSON?

---

## 6. Estilos

**Archivos:** `src/lib/shared/styles/app.css`, `src/routes/+layout.svelte`, `src/app.html`

- `@import 'tailwindcss'` activa Tailwind v4 (que se configura en CSS, no en un `tailwind.config.js`).
- `@theme` define los tokens: `--color-accent` crea automáticamente las clases `bg-accent`, `text-accent`, `border-accent`, etc.
- El layout importa el CSS una sola vez; `app.html` aplica `bg-surface text-ink font-sans` al `<body>`.

**Concepto — layout de SvelteKit y `{@render children()}`.** `+layout.svelte` envuelve a todas las páginas. `children` es la página actual (un *snippet*) y `{@render children()}` la dibuja. Es el reemplazo de `<slot />` de Svelte 4.

**Preguntas**
1. Si agregás `--color-warning: …` dentro de `@theme`, ¿qué clases nuevas podés usar sin tocar nada más?
2. ¿Por qué `conventions.md` prohíbe `bg-[#123456]` en componentes?
3. ¿Qué es `$props()` en `+layout.svelte` y qué te devuelve?

---

## 7. El formato del contenido y su validación

Esta es la parada más larga. Leé primero `docs/03-content/territory-format.md` y después:

1. **`src/lib/modules/knowledge/domain/territory.schema.ts`** — el esquema Valibot del formato fuente. Los tipos (`Territory`, `Exercise`…) se *infieren* del esquema con `v.InferOutput`, no se escriben a mano. `v.variant('type', [...])` elige el esquema del ejercicio según su campo `type`. `v.strictObject` rechaza campos desconocidos, así un error de tipeo (`"sumary"`) no pasa en silencio.
2. **`.../domain/published-territory.ts`** — los tipos de lo que la app va a cargar en la Fase 1: igual al fuente, pero los numéricos llegan con `variants` ya calculadas.
3. **`scripts/content/issues.ts`** — qué es un problema (`Issue`) y qué es una regla (`Rule`: una función que recibe un territorio y devuelve problemas).
4. **`scripts/content/rules/structure.ts`** (reglas 2 y 3), **`graph.ts`** (4 y 5), **`pedagogy.ts`** (6 a 11), **`numeric.ts`** (12, 13 y la parte numérica de la 10).
5. **`scripts/content/numeric-variants.ts`** — arma los valores de cada parámetro, elige combinaciones con un azar con semilla y evalúa las expresiones con mathjs.
6. **`scripts/content/validate-catalog.ts`** — corre la regla 1 (esquema) y después todas las demás.
7. **`scripts/content/validate.ts`** y **`build.ts`** — los únicos archivos con efectos (leer y escribir disco, `process.exit`). Todo lo anterior es puro y por eso se testea fácil.
8. **`scripts/content/__tests__/`** — `fixtures.ts` es un territorio que cumple todo; cada test rompe una sola cosa y verifica que salte exactamente la regla esperada.

**Concepto — validar en el borde.** Los datos externos (un JSON) entran como `unknown`. `v.safeParse` los convierte en datos tipados o en una lista de problemas. Después de ese punto el código confía en los tipos.

**Concepto — núcleo puro, cáscara con efectos.** `validate.ts` y `build.ts` son finitos a propósito: leen, llaman funciones puras, imprimen. Es el mismo patrón que van a seguir los casos de uso de la Fase 1.

**Concepto — determinismo.** La semilla de las variantes sale de `<territorio>:<ejercicio>`. Cada build genera los mismos números, y un `variantId` guardado en el diario de un usuario sigue significando lo mismo.

**Preguntas**
1. ¿Por qué las reglas 3 y 4 necesitan ver todos los territorios y no solo uno? ¿Qué hace la validación cuando un prerrequisito apunta a un territorio que todavía no existe?
2. Si cambiás el `id` de un ejercicio numérico, ¿qué les pasa a sus variantes? ¿Por qué eso sería un problema para los usuarios? (Pista: `data-model.md`, «Identificadores estables».)
3. La regla 10 dice que las pistas van «de la más general a la más específica». ¿Por qué esa parte no la verifica el código?

---

## 8. El territorio de ejemplo

**Archivo:** `content/territories/ejemplo-angulos/territory.json`

Dos conceptos (grados y radianes) y tres objetivos: uno `remember`, uno `understand` (con checklist) y uno `apply` (con cuatro ejercicios de cuatro tipos). Probá:

```bash
pnpm content:validate   # 0 errores
pnpm content:build      # genera static/content/
```

Después abrí `static/content/territories/ejemplo-angulos.json` y buscá `convertir-angulo-notable`: vas a ver las variantes con el enunciado ya completado y la respuesta como número.

Ejercicio práctico: dejá `"hints": []` en `factor-de-conversion`, cambiá `"variants": 6` a `"variants": 9` en `convertir-angulo-notable` y corré `pnpm content:validate`. Leé los errores y explicá por qué aparece cada uno. Después deshacé los cambios.

**Preguntas**
1. ¿Por qué `explicar-radian` necesita `explainChecklist` y `identificar-angulos-notables` no?
2. Cada distractor tiene `misconceptionId`. ¿Qué principio de `pedagogy.md` exige eso y qué va a hacer la app con ese dato?
3. ¿Por qué el territorio queda en `draft` y quién puede cambiarlo a `published`?

---

## 9. PWA: manifest y service worker

**Archivos:** `static/manifest.webmanifest`, `static/icons/`, `src/service-worker/index.ts`, `tests/e2e/offline.e2e.ts`, `tests/e2e/playwright.config.ts`

- El **manifest** le dice al navegador que la app se puede instalar: nombre, íconos, colores y `display: standalone` (sin barra del navegador).
- El **service worker** es un script que el navegador corre aparte de la página y que intercepta sus pedidos de red:
  - `install`: guarda en caché todo lo necesario (el build, `static/` incluido el contenido, y la página de inicio).
  - `activate`: borra cachés de versiones anteriores.
  - `fetch`: archivos del build y de `static/` → primero caché; páginas → primero red y, si no hay, caché.
- SvelteKit lo registra solo; en `pnpm dev` no se usa, solo en el build de producción.
- El test e2e lo prueba de verdad: carga la app, espera a que el service worker tome el control, corta la red (`context.setOffline(true)`), recarga y verifica que la página y el catálogo de territorios siguen disponibles.

**Concepto — contexto del service worker.** No tiene `window` ni DOM: tiene `self` (`ServiceWorkerGlobalScope`), `caches` y eventos. Por eso usa otro `tsconfig` con los tipos de WebWorker.

**Preguntas**
1. ¿Por qué el test recarga la página una vez antes de cortar la red?
2. ¿Por qué el caché se llama `atlas-${version}` y qué pasaría si se llamara siempre igual?
3. ¿Por qué los archivos de `static/` se sirven «caché primero» y las páginas «red primero»?

---

## Siguiente paso

Con esto entendido, la Fase 1 arranca por `knowledge`: cargar el territorio publicado (`published-territory.ts`) y consultar el grafo de prerrequisitos. Vas a ver por primera vez las capas `application` (casos de uso y puertos) e `infrastructure` (adaptadores) en acción.
