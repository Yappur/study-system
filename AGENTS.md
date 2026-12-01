# ATLAS ONE — Guía para agentes de IA

> Punto de entrada del proyecto. Leelo completo antes de tocar código.
> Este archivo es corto a propósito: el detalle vive en `docs/`.

## Qué estamos construyendo

ATLAS ONE es una aplicación web instalable (PWA) para aprender disciplinas de forma estructurada y basada en evidencia científica sobre el aprendizaje. Combina:

- un **mapa de conocimiento** con conceptos, objetivos de aprendizaje y prerrequisitos;
- **sesiones de estudio** basadas en recuperación activa (no en lectura pasiva);
- **práctica** con corrección determinista y diagnóstico de errores típicos;
- **repaso espaciado** con el algoritmo FSRS;
- una **capa de motivación** con forma de exploración de territorios.

Tres decisiones sostienen todo el diseño:

1. **La IA trabaja al crear contenido, no al estudiar.** Los territorios se generan una vez con IA, se revisan y se publican como datos estáticos. La app funciona completa sin IA en tiempo de uso. → `docs/adr/0002-ia-en-creacion-no-en-uso.md`
2. **Local-first.** El progreso del usuario vive en su dispositivo como un diario de eventos; la nube solo sincroniza. → `docs/adr/0001-local-first-y-diario-de-eventos.md`
3. **El juego es una capa, no el núcleo.** La lógica de aprendizaje no sabe que existe el juego. La capa de motivación solo lee. → `docs/01-product/modules.md`

## Estado actual

**Fase 1 — MVP de estudio.** La Fase 0 (fundaciones) está terminada. Ver `docs/01-product/roadmap.md`.

## Qué leer según la tarea

| Si vas a...                          | Leé primero                                                         |
| ------------------------------------ | ------------------------------------------------------------------- |
| Cualquier tarea                      | `docs/00-vision/vision.md`, `docs/02-architecture/architecture.md`  |
| Crear, mover o nombrar archivos      | `docs/02-architecture/project-structure.md`                         |
| Tocar lógica de aprendizaje          | `docs/00-vision/pedagogy.md`, `docs/02-architecture/data-model.md`  |
| Trabajar dentro de un módulo         | `docs/01-product/modules.md`                                        |
| Agregar o cambiar una dependencia    | `docs/02-architecture/stack.md`                                     |
| Crear o editar contenido             | `docs/03-content/territory-format.md`, `docs/03-content/content-authoring.md` |
| Escribir código                      | `docs/04-engineering/conventions.md`, `docs/04-engineering/workflow.md` |
| Entender por qué algo es como es     | `docs/adr/`                                                         |
| Saber qué entra en la primera versión | `docs/01-product/mvp-scope.md`                                     |

## Reglas no negociables

1. **Regla de dependencias:** `ui → application → domain`. `infrastructure` implementa los puertos definidos en `application`. El dominio no importa frameworks, Svelte, Dexie, `fetch` ni nada con efectos.
2. **Módulos encapsulados:** un módulo usa a otro solo a través de su `index.ts` público. Nunca importes archivos internos de otro módulo.
3. **Ningún archivo suelto:** todo vive en la carpeta de su módulo y su capa. Están prohibidas las carpetas genéricas tipo `utils/`, `helpers/` o `common/` fuera de `shared/`, y dentro de `shared/` solo con nombre específico.
4. **Funciona sin red y sin IA:** toda función con IA es una mejora opcional detrás del módulo `assist`.
5. **El progreso es un diario:** el estado del usuario se escribe solo como eventos inmutables en `progress`. Los estados derivados nunca se mutan a mano.
6. **Corrección determinista:** nunca se usa IA para decidir si una respuesta es correcta.
7. **Solo se premia lo que produce aprendizaje:** recuperar, acertar, corregir errores, repasar a tiempo. Nunca tiempo en pantalla ni lectura.
8. **Sin sobreingeniería:** no agregues capas, librerías ni abstracciones sin una necesidad presente y concreta. Ver `docs/04-engineering/conventions.md` → «Cuándo NO abstraer».
9. **El presupuesto de performance es un requisito** (`docs/02-architecture/architecture.md` → «Presupuesto de performance»).
10. **Idioma:** código, identificadores y commits en inglés; documentación, contenido y textos de interfaz en español.

## Comandos

```bash
pnpm dev               # servidor de desarrollo
pnpm test              # tests unitarios y de casos de uso (Vitest)
pnpm test:e2e          # tests end-to-end (Playwright)
pnpm check             # tipos + lint + reglas de arquitectura
pnpm content:validate  # valida todos los territorios contra el esquema y las reglas
pnpm content:build     # genera variantes y publica el contenido estático
pnpm db:migrate        # aplica migraciones del servidor de sincronización
```

## Definición de terminado

- Los tests del dominio y de los casos de uso pasan, y `pnpm check` queda limpio.
- El funcionamiento offline sigue intacto.
- Se respeta el presupuesto de performance.
- Si cambió una decisión, se actualizó el documento correspondiente o se agregó un ADR.

## Forma de trabajo

Resumen de `docs/04-engineering/workflow.md`: entender → planificar → tests del dominio → implementar en rebanadas verticales chicas → verificar → documentar.
