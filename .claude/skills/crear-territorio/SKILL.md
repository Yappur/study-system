---
name: crear-territorio
description: Crea o amplía un territorio de contenido de ATLAS ONE (conceptos, objetivos, prerrequisitos, errores típicos, ejercicios) siguiendo el formato y las reglas pedagógicas del proyecto. Usar al crear un territorio nuevo, agregar conceptos o ejercicios a uno existente, o corregir contenido.
---

# Crear territorio

Generás contenido educativo que va a usar gente real para aprender. La corrección y la claridad importan más que la cantidad.

## Antes de empezar

Leé, en este orden:
1. `docs/00-vision/pedagogy.md`
2. `docs/03-content/territory-format.md`
3. `docs/03-content/content-authoring.md`
4. Si el territorio ya existe: `content/territories/<id>/territory.json`.

## Paso 1 — Solo la estructura

Generá únicamente `concepts` (id, título, resumen, `whyItMatters`, sin explicaciones), `objectives` y `prerequisites`. Escribilos en el archivo con `"status": "draft"`.

Reglas:
- Un objetivo debe poder evaluarse con un ejercicio de 1 a 3 minutos. Si no, dividilo.
- Redactá los objetivos como acciones observables: «calcula», «identifica», «explica», «elige». Nunca «entiende» o «conoce».
- Un prerrequisito es `required` solo si sin él el objetivo es imposible de lograr. Si solo ayuda, es `recommended`.
- Cada prerrequisito lleva un `reason` de una línea.
- Apuntá a 25-35 conceptos y 2-3 objetivos por concepto.

Después de escribir la estructura, **detenete** y mostrá un resumen del grafo (raíces, cadenas más largas, objetivos por nivel) para que el autor lo revise. No sigas hasta recibir confirmación.

## Paso 2 — Contenido de a un concepto

Por cada concepto, en orden topológico (de las raíces hacia adelante):

1. **Explicaciones**, las cinco:
   - `intuition`: qué es y para qué sirve, sin fórmulas, en 2 a 4 oraciones.
   - `analogy`: una comparación con algo cotidiano.
   - `example`: una situación concreta y real.
   - `formal`: definición rigurosa; fórmulas en LaTeX entre `$...$`.
   - `limits`: dónde deja de valer la analogía o la definición simple.
2. **Errores típicos**: 1 a 3 por objetivo, que sean errores que los estudiantes cometen de verdad, cada uno con su `correction`.
3. **Ejercicios** según las reglas de validación de `territory-format.md`:
   - Al menos 4 por objetivo `apply`/`transfer`, con variedad real de contexto, no solo de números.
   - Al menos 1 apto para `pretest` por objetivo.
   - Distractores construidos a partir de los errores típicos.
   - Pistas en escalera: pregunta orientadora → estrategia → procedimiento.
   - `flashcard` solo para definiciones y datos puntuales: varias distintas por objetivo, sin pistas (reglas en `territory-format.md`).
   - Todo territorio lleva su `category`.
   - Para `numeric`, la `answer` y los `commonWrongAnswers` como expresiones evaluables por mathjs.
4. Corré `pnpm content:validate` y corregí todo error antes de pasar al siguiente concepto.

## Rigor

- Verificá cada fórmula y definición. Si no estás seguro de algo, marcalo con `"needsReview": true` en ese elemento y decilo en el resumen. Nunca inventes datos, fechas ni citas.
- Declarar una fuente en `sources` significa que el contenido es consistente con esa fuente. No agregues fuentes que no correspondan.
- Escribí en español neutro y claro para alguien que nunca vio el tema. Evitá jerga sin definirla antes.
- No copies texto de libros: explicá con palabras propias.

## Al terminar

Informá:
- conceptos y objetivos creados o modificados;
- elementos marcados con `needsReview`;
- resultado de `pnpm content:validate`;
- recordatorio de que el territorio queda en `draft` hasta la revisión humana.

Nunca cambies `status` a `reviewed` ni a `published`: eso lo hace el autor.
