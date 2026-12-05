# Estructura del proyecto

Regla general: **cada archivo vive en una carpeta que dice qué es**. Si un archivo nuevo no encaja en ningún lugar de este documento, el problema es de diseño: se discute antes de crearlo.

## Árbol

```
atlas-one/
├── AGENTS.md                     # entrada para agentes de IA
├── CLAUDE.md                     # importa AGENTS.md + notas de Claude Code
├── README.md                     # entrada para personas
├── package.json                  # ┐ archivos de configuración: viven en la raíz
├── pnpm-workspace.yaml           # │ porque las herramientas los buscan ahí.
├── vite.config.ts                # │ No se agrega ningún otro archivo en la raíz.
├── tsconfig.json                 # │ En SvelteKit 3 la configuración del framework
├── biome.json                    # │ va dentro de vite.config.ts (no hay svelte.config.js).
├── drizzle.config.ts             # │ (fase 2)
├── .dependency-cruiser.cjs       # │
├── .gitignore                    # │
├── .gitattributes                # ┘ fuerza finales de línea LF
│
├── .claude/
│   └── skills/
│       └── crear-territorio/
│           └── SKILL.md
│
├── docs/                         # ver README.md
│
├── content/
│   ├── territories/
│   │   └── <territory-id>/
│   │       ├── territory.json    # el territorio completo
│   │       └── assets/           # imágenes SVG del territorio
│   └── companions/               # modelos .glb originales de los compañeros (ADR 0006)
│
├── scripts/
│   ├── content/
│   │   ├── validate.ts           # pnpm content:validate (solo E/S: lee, imprime, sale)
│   │   ├── build.ts              # pnpm content:build (solo E/S: escribe static/content)
│   │   ├── validate-catalog.ts   # aplica el esquema y las 14 reglas a todos los territorios
│   │   ├── rules/                # una regla o familia de reglas por archivo
│   │   ├── numeric-variants.ts   # variantes de ejercicios numéricos (mathjs)
│   │   ├── publish-territory.ts  # formato publicado + control del presupuesto
│   │   └── __tests__/
│   └── models/
│       └── build.ts              # pnpm models:build: comprime los .glb y genera los renders WebP
│
├── database/
│   └── migrations/               # migraciones generadas por Drizzle (fase 2)
│
├── static/                       # manifest.webmanifest, icons/, fuentes
│   ├── content/                  # generado por content:build (ignorado por git)
│   └── companions/               # generado por models:build: .glb comprimidos + .webp (versionado)
│
├── tests/
│   └── e2e/                      # Playwright; un archivo por flujo
│       └── playwright.config.ts  # acá y no en la raíz
│
└── src/
    ├── app.html                  # ┐ requeridos por SvelteKit
    ├── app.d.ts                  # │
    ├── hooks.server.ts           # │ (fase 2)
    ├── service-worker/           # │ index.ts + tsconfig.json propio: corre en otro
    │                             # ┘ contexto (WebWorker), con otros tipos globales
    │
    ├── routes/                   # rutas delgadas: solo componen UI
    │   ├── +layout.svelte
    │   ├── +page.svelte          # inicio
    │   ├── study/
    │   ├── map/[territoryId]/
    │   └── api/sync/             # fase 2
    │
    └── lib/
        ├── composition/          # raíz de composición (único lugar que instancia adaptadores)
        │   ├── browser.ts
        │   ├── dexie-stores.ts   # adaptadores Dexie, cargados con import() (ADR 0005)
        │   ├── server.ts
        │   └── testing.ts
        │
        ├── shared/
        │   ├── kernel/           # Result, Id, Clock, IdGenerator, errores base
        │   ├── ui/               # componentes de diseño genéricos (Button, Card, Skeleton)
        │   ├── companion/        # catálogo de compañeros, sus frases, render WebP y contexto
        │   ├── styles/           # app.css: @import de Tailwind + tokens en @theme
        │   └── i18n/             # textos de interfaz que se repiten (es.ts)
        │
        └── modules/
            ├── knowledge/
            ├── practice/
            ├── progress/
            ├── review/
            ├── study/
            ├── motivation/
            ├── assist/
            └── account/
```

## Estructura interna de un módulo

Todos los módulos siguen la misma forma. Ejemplo con `practice`:

```
modules/practice/
├── index.ts                      # API pública: lo ÚNICO importable desde afuera
├── domain/
│   ├── exercise.ts               # entidad y tipos de ejercicio
│   ├── answer.ts                 # value object de respuesta
│   ├── checkers/                 # un corrector por tipo (estrategia)
│   │   ├── single-choice.checker.ts
│   │   ├── numeric.checker.ts
│   │   └── index.ts              # registro: tipo → corrector
│   └── hint-ladder.ts
├── application/
│   ├── ports/
│   │   └── exercise-source.port.ts
│   ├── check-answer.use-case.ts
│   ├── get-next-hint.use-case.ts
│   └── pick-exercise.use-case.ts
├── infrastructure/
│   └── static-exercise-source.ts # lee ejercicios del contenido publicado
├── ui/
│   ├── ExerciseView.svelte
│   ├── exercise-types/
│   │   ├── SingleChoice.svelte
│   │   └── Numeric.svelte
│   └── HintButton.svelte
└── __tests__/
    ├── domain/
    └── application/
```

No todos los módulos necesitan todas las capas. Si un módulo no tiene `infrastructure`, la carpeta no existe. **No se crean carpetas vacías por simetría.**

## Convenciones de nombres de archivo

| Tipo                      | Patrón                         | Ejemplo                          |
| ------------------------- | ------------------------------ | -------------------------------- |
| Entidad / value object    | `kebab-case.ts`                | `objective.ts`                   |
| Caso de uso               | `<verbo>-<sustantivo>.use-case.ts` | `plan-session.use-case.ts`   |
| Puerto                    | `<nombre>.port.ts`             | `journal-store.port.ts`          |
| Adaptador                 | `<tecnologia>-<nombre>.ts`     | `dexie-journal-store.ts`         |
| Código solo de servidor   | sufijo `.server.ts`            | `drizzle-journal.server.ts`      |
| Componente Svelte         | `PascalCase.svelte`            | `TerritoryMap.svelte`            |
| Store/estado de UI        | `<nombre>.svelte.ts`           | `session-state.svelte.ts`        |
| Test                      | `<archivo>.test.ts`            | `plan-session.use-case.test.ts`  |

El sufijo `.server.ts` hace que SvelteKit impida importar ese archivo desde el cliente.

## Dónde va cada cosa

| Quiero agregar...                         | Va en                                                     |
| ----------------------------------------- | --------------------------------------------------------- |
| Una regla de negocio                      | `modules/<módulo>/domain/`                                |
| Una acción del usuario o del sistema      | `modules/<módulo>/application/<accion>.use-case.ts`       |
| Una interfaz hacia algo externo           | `modules/<módulo>/application/ports/`                     |
| La implementación de esa interfaz         | `modules/<módulo>/infrastructure/`                        |
| Un componente de un módulo                | `modules/<módulo>/ui/`                                    |
| Un componente visual genérico sin lógica  | `shared/ui/`                                              |
| Un tipo usado por todos los módulos       | `shared/kernel/` (solo si de verdad lo usan 3 o más)      |
| Un texto de interfaz                      | En el componente; si se repite, `shared/i18n/es.ts`       |
| Una página nueva                          | `routes/` (delgada) + componentes en el módulo            |
| Un territorio                             | `content/territories/<id>/territory.json`                 |
| Una decisión que cuesta mucho revertir    | `docs/adr/NNNN-titulo.md`                                 |

## Prohibido

- Carpetas `utils/`, `helpers/`, `common/`, `misc/` o `lib/` anidadas.
- Archivos de más de ~250 líneas (señal de que hacen más de una cosa).
- Barrels (`index.ts`) dentro de capas. El único `index.ts` re-exportador es el público del módulo y el registro de correctores.
- Lógica en `routes/` más allá de componer componentes y cargar datos.
