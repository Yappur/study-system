# Formato de un territorio

Un territorio es un archivo `content/territories/<territory-id>/territory.json`. El esquema formal está en Valibot (`scripts/content/` lo importa desde `modules/knowledge/domain`) y este documento lo describe.

## Identificadores

- `kebab-case`, en español, sin tildes: `seno-y-coseno`, `descomponer-vector`.
- Únicos dentro del territorio; los de objetivos y ejercicios, únicos en todo el catálogo (regla 14).
- Referencias a otro territorio: `<territory-id>:<id>` (por ejemplo `algebra-base:despejar-ecuacion-lineal`).
- **Estables para siempre.** Ver `data-model.md`.

## Categoría

`category` agrupa las islas para filtrarlas. Es una lista cerrada (`TERRITORY_CATEGORIES`, en el dominio de `knowledge`): `matematica`, `programacion` y `medicina`. Sumar una es agregarla ahí y ponerle nombre en `shared/i18n/es.ts`.

## Ejemplo mínimo

```json
{
  "id": "trigonometria-y-vectores",
  "title": "Trigonometría y vectores",
  "summary": "Las herramientas para describir ángulos, direcciones y magnitudes.",
  "category": "matematica",
  "version": 1,
  "status": "draft",
  "concepts": [
    {
      "id": "seno-y-coseno",
      "title": "Seno y coseno",
      "summary": "Razones entre los lados de un triángulo rectángulo según un ángulo.",
      "whyItMatters": "Permiten pasar de un ángulo a distancias reales: descomponer fuerzas, ubicar puntos, describir ondas.",
      "explanations": {
        "intuition": "…",
        "analogy": "…",
        "example": "…",
        "formal": "En un triángulo rectángulo, $\\sin\\theta = \\frac{\\text{opuesto}}{\\text{hipotenusa}}$ …",
        "limits": "La definición con triángulos solo vale para 0° < θ < 90°; para otros ángulos se usa el círculo unitario."
      }
    }
  ],
  "objectives": [
    {
      "id": "calcular-cateto-con-seno",
      "conceptId": "seno-y-coseno",
      "statement": "Calcula un cateto dado la hipotenusa y el ángulo opuesto usando el seno.",
      "level": "apply"
    },
    {
      "id": "explicar-seno",
      "conceptId": "seno-y-coseno",
      "statement": "Explica qué representa el seno de un ángulo.",
      "level": "understand",
      "explainChecklist": [
        "Menciona que es una razón (cociente) entre dos lados.",
        "Identifica cuáles lados: opuesto e hipotenusa.",
        "Aclara que depende solo del ángulo, no del tamaño del triángulo."
      ]
    }
  ],
  "prerequisites": [
    {
      "from": "algebra-base:despejar-ecuacion-lineal",
      "to": "calcular-cateto-con-seno",
      "strength": "required",
      "reason": "Hay que despejar el cateto de la razón."
    }
  ],
  "relations": [],
  "misconceptions": [
    {
      "id": "seno-adyacente",
      "objectiveId": "calcular-cateto-con-seno",
      "description": "Usa el cateto adyacente en lugar del opuesto.",
      "correction": "El seno relaciona el lado OPUESTO al ángulo con la hipotenusa. El adyacente va con el coseno."
    }
  ],
  "exercises": [
    {
      "id": "cateto-seno-01",
      "objectiveId": "calcular-cateto-con-seno",
      "type": "numeric",
      "contexts": ["practice", "review", "challenge"],
      "prompt": "Una escalera de {h} m apoyada en una pared forma un ángulo de {a}° con el piso. ¿A qué altura toca la pared?",
      "params": {
        "h": { "min": 3, "max": 8, "step": 0.5 },
        "a": { "values": [20, 30, 60, 70] }
      },
      "answer": "h * sin(a * pi / 180)",
      "tolerance": 0.01,
      "unit": "m",
      "variants": 12,
      "hints": [
        "¿Qué lado del triángulo es la altura respecto del ángulo con el piso?",
        "La altura es el lado opuesto al ángulo. ¿Qué razón usa opuesto e hipotenusa?",
        "altura = hipotenusa × sen(ángulo)"
      ],
      "commonWrongAnswers": [
        { "answer": "h * cos(a * pi / 180)", "misconceptionId": "seno-adyacente" }
      ]
    }
  ],
  "sources": [
    { "id": "stewart-precalculo", "title": "Precálculo", "author": "James Stewart", "kind": "book" }
  ]
}
```

## Tipos de ejercicio

| Tipo            | Campos propios                                                                 | Corrección                                                     |
| --------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `single_choice` | `options: { id, text, misconceptionId? }[]`, `correctOptionId`                 | Igualdad de id. Cada distractor **debe** tener `misconceptionId`. |
| `numeric`       | `params`, `answer` (expresión), `tolerance`, `unit?`, `variants`, `commonWrongAnswers?` | Variantes generadas en build; error relativo ≤ `tolerance`. Una respuesta que coincide con `commonWrongAnswers` dispara su error típico. |
| `short_text`    | `acceptedAnswers: string[]`, `normalize: { case, accents, spaces }`            | Coincidencia normalizada con alguna respuesta aceptada.        |
| `ordering`      | `items: { id, text }[]`, `correctOrder: string[]`                              | Igualdad de orden.                                             |
| `explain`       | sin campos extra: usa `explainChecklist` del objetivo                          | Autoevaluación por checklist. Aprobado = todos los ítems marcados. |
| `flashcard`     | `back` (`prompt` es el frente); solo `practice` y `review`, con `hints: []`      | Autoevaluación: «La sabía» o «No la sabía». Evidencia débil (pedagogy.md → «Tarjetas»). |

Los `numeric` llegan a la app ya con variantes resueltas: `{ variantId, prompt, answer, wrongAnswers[] }`. La app no evalúa expresiones.

## Reglas de validación (`pnpm content:validate`)

**Estructura**
1. El JSON cumple el esquema.
2. Todos los ids son únicos y en `kebab-case`.
3. Toda referencia (`conceptId`, `objectiveId`, `misconceptionId`, prerrequisitos) existe.

**Grafo**
4. Los prerrequisitos forman un grafo acíclico (también entre territorios).
5. No hay objetivos aislados: todo objetivo tiene al menos un prerrequisito o al menos un objetivo que depende de él.

**Pedagogía**
6. Cada objetivo `apply` o `transfer` tiene **al menos 4 ejercicios** y al menos 2 aptos para `review`, para variar en los repasos.
7. Cada objetivo tiene al menos 1 ejercicio apto para `pretest`.
8. Cada objetivo `understand` tiene `explainChecklist` con 2 a 5 ítems.
9. Cada distractor de `single_choice` tiene `misconceptionId`.
10. Cada ejercicio tiene de 1 a 3 pistas, de la más general a la más específica, y **ninguna** contiene la respuesta final, salvo la última, que puede mostrar el procedimiento.
11. Cada concepto tiene las cinco explicaciones completas.

**Calidad numérica**
12. Las variantes de `numeric` evalúan sin error y con valores finitos.
13. Ningún `commonWrongAnswer` coincide con la respuesta correcta en ninguna variante.

**Catálogo**
14. Los ids de objetivos y de ejercicios son únicos en **todo el catálogo**, no solo dentro del territorio. El diario del usuario los guarda sin el prefijo del territorio (`data-model.md`), así que un id repetido mezclaría el progreso de dos objetivos distintos.

**Tarjetas**
15. Una `flashcard` solo admite los contextos `practice` y `review` y no lleva pistas. No cuenta para la regla 6.

Un territorio solo pasa a `published` si valida sin errores **y** pasó la revisión humana de `content-authoring.md`.
