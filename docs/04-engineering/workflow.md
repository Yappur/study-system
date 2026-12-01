# Forma de trabajo para agentes de IA

## Antes de escribir código

1. **Leé** los documentos que indica la tabla de `AGENTS.md` para tu tarea.
2. **Ubicá** la tarea: ¿qué módulo? ¿qué capa? Si toca más de un módulo, listá cuáles y por qué.
3. **Verificá** que no contradiga `pedagogy.md`, `architecture.md` ni los ADR. Si contradice, detenete y explicá el conflicto.
4. **Planificá** en voz alta: archivos a crear o modificar, puertos nuevos, tests. Para cambios de más de un módulo, esperá confirmación del plan.

## Al implementar

Trabajá en **rebanadas verticales**: una capacidad completa y pequeña (dominio → caso de uso → adaptador → UI) en lugar de una capa entera de una vez.

Orden dentro de cada rebanada:

1. **Dominio + tests.** Primero los tests de las reglas, después el código.
2. **Caso de uso + test** con adaptadores en memoria.
3. **Adaptador real + test de contrato.**
4. **UI.**
5. **Composición:** conectar en `src/lib/composition/`.
6. **Ruta**, si hace falta.

## Al terminar

```bash
pnpm check   # tipos, lint y arquitectura
pnpm test    # unitarios y casos de uso
```

Y además:

- Si tocaste la UI de estudio, probá una sesión completa en modo offline.
- Si agregaste una dependencia, actualizá `stack.md` y medí el bundle.
- Si tomaste una decisión que alguien podría querer revertir, escribí un ADR en `docs/adr/`.
- Si cambiaste el comportamiento de un módulo, actualizá `modules.md`.
- Marcá el avance en `roadmap.md`.

## Qué hacer ante la duda

| Situación                                           | Acción                                                |
| --------------------------------------------------- | ----------------------------------------------------- |
| No sabés en qué módulo va algo                      | Revisá `modules.md`. Si sigue sin encajar, preguntá.  |
| Necesitás algo de otro módulo que no está en su API | Proponé agregarlo a su `index.ts`, no lo importes por dentro. |
| Una regla pedagógica parece incorrecta              | No la cambies en el código: proponé el cambio en `pedagogy.md`. |
| Te tienta agregar una librería                      | Seguí las reglas de `stack.md`.                       |
| El contenido de un territorio parece incorrecto     | Señalalo; no lo «arregles» sin verificar con la fuente. |

## Formato de ADR

Archivo `docs/adr/NNNN-titulo-en-kebab.md`:

```markdown
# NNNN — Título

- Estado: propuesto | aceptado | reemplazado por NNNN
- Fecha: AAAA-MM-DD

## Contexto
Qué problema hay y qué restricciones aplican.

## Decisión
Qué se decidió.

## Consecuencias
Qué se gana, qué se pierde y qué queda más difícil.

## Alternativas consideradas
Qué se descartó y por qué.
```
