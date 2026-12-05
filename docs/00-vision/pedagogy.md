# Fundamentos pedagógicos

Este documento define **cómo enseña ATLAS ONE y por qué**. Toda funcionalidad de estudio tiene que poder rastrearse a uno de estos principios. Si una propuesta contradice este documento, se discute antes de implementarla.

## Principios y cómo se traducen al sistema

### 1. Práctica de recuperación (testing effect)

Intentar recordar fortalece la memoria mucho más que releer. Es una de las dos técnicas con mayor utilidad en la revisión de Dunlosky et al. (2013); releer y subrayar quedaron entre las de baja utilidad.

**En el sistema:**
- No existe un modo «leer». Toda explicación viene antes o después de un intento de recuperación.
- El repaso siempre es con ejercicios, nunca mostrando la explicación de nuevo.

### 2. Práctica espaciada

Distribuir el estudio en el tiempo retiene más que concentrarlo. Es la otra técnica de alta utilidad en Dunlosky et al. (2013).

**En el sistema:**
- El módulo `review` agenda repasos con FSRS (Free Spaced Repetition Scheduler).
- La unidad de repaso es el **objetivo de aprendizaje**, no la pregunta: cada repaso elige un ejercicio distinto del mismo objetivo para evitar memorizar respuestas.

### 3. Práctica intercalada (interleaving)

Mezclar problemas de distintos temas obliga a elegir la estrategia correcta, que es lo que exige un examen real. Rohrer et al. (2014) midieron 72 % contra 38 % frente a la práctica en bloques.

**En el sistema:**
- Cada sesión cierra con un «desafío mixto» de objetivos ya practicados, sin indicar a qué tema pertenece cada problema.

### 4. Pretesting (intentar antes de estudiar)

Intentar responder antes de recibir la explicación mejora el aprendizaje posterior, aunque el intento falle (Pan & Sana, 2021).

**En el sistema:**
- Antes de un objetivo nuevo hay un «sondeo» de 2 a 3 preguntas. Fallar no penaliza ni resta progreso.

### 4 bis. Diagnóstico inicial

Quien ya sabe parte de un tema no debería recorrerlo desde cero, pero tampoco se le puede creer sin evidencia. El diagnóstico **supone** y los repasos **confirman**.

**En el sistema:**
- Al empezar un territorio sin evidencia se pregunta «¿Ya sabés algo de esto?». «Empiezo de cero» va directo a la expedición; «Ya sé algo» abre un test adaptativo de **máximo 15 preguntas** (`DIAGNOSTIC_MAX_QUESTIONS`, dominio de `study`).
- El test recorre el grafo de prerrequisitos obligatorios. Cada pregunta va al objetivo que más resuelve en el peor caso (el intermedio de lo pendiente); después de un acierto se buscan objetivos más avanzados y después de un fallo, sus prerrequisitos. Un acierto supone sabidos los prerrequisitos; un fallo, no sabido lo que depende del objetivo.
- Se pregunta con ejercicios de repaso o práctica, **sin pistas**, con la apuesta de confianza y el feedback de siempre. Las respuestas se registran con contexto `diagnostic`.
- **Qué otorga:** un acierto sin pistas con confianza ≥ 2 (`DIAGNOSTIC_MIN_CONFIDENCE`) deja el objetivo en `practicing`, nunca en `solid` ni `mastered`, y no cuenta como uno de los aciertos para `solid`. Con «Estoy adivinando» un acierto no prueba nada: cuenta como fallo para el recorrido y deja el objetivo en `introduced`, igual que un error.
- Ese acierto agenda el objetivo para un **repaso pronto** (calificación FSRS `Hard`): los repasos posteriores confirman lo que el diagnóstico supuso. Los errores no crean tarjeta: el objetivo se aprende con el flujo normal.
- Los prerrequisitos obligatorios (directos e indirectos) de un objetivo acertado que no se preguntaron quedan en `introduced` (`ObjectiveIntroduced` con `via: diagnostic`): salen de la niebla, pero sin evidencia propia.

### 5. Confianza y efecto de hipercorrección

Los errores cometidos con alta confianza se corrigen mejor tras el feedback (Butterfield & Metcalfe, 2001), pero tienden a reaparecer con el tiempo si no se repasan.

**En el sistema:**
- Cada respuesta registra una confianza de 1 a 3.
- Un error con confianza 3 es un **espejismo**: se muestra con feedback destacado y tiene prioridad en el próximo repaso.
- La **calibración** (qué tan bien sabés lo que sabés) es una métrica visible.

**Cómo se mide la calibración.** Cada nivel de confianza «promete» una tasa de aciertos:

| Confianza | Etiqueta en la UI        | Aciertos esperados |
| --------- | ------------------------ | ------------------ |
| 1         | «Estoy adivinando»       | 40 %               |
| 2         | «Creo que sí»            | 70 %               |
| 3         | «Estoy seguro»           | 95 %               |

**La UI nunca muestra la confianza como número.** El usuario elige entre las tres etiquetas de la tabla, que dicen qué tan probable cree que es acertar; el 1, 2 o 3 existe solo en el diario. Un número invita a usarlo como escala arbitraria («un 2 por las dudas»), mientras que una frase obliga a hacerse la pregunta que la calibración mide: ¿cuánto creo saber esto? Si las etiquetas cambian, tienen que seguir reflejando los aciertos esperados de la tabla (los textos viven en `shared/i18n/es.ts`).

El puntaje es `1 − Σ (nᵢ / N) · |aciertoᵢ − esperadoᵢ|`: para cada nivel, cuánto se aleja lo que acertaste de lo que prometía, ponderado por cuántas respuestas diste con ese nivel. 1 es calibración perfecta. Mide si sabés lo que sabés, no cuánto sabés: dudar (confianza 1) y fallar también está bien calibrado.

**Mínimo de evidencia: 20 respuestas.** Con menos, una sola respuesta mueve la tasa de un nivel en decenas de puntos, y la métrica mostraría ruido como si fuera un dato. Hasta llegar a 20 respuestas (en el período que se mide) la proyección devuelve **«datos insuficientes»** junto con cuántas faltan; los conteos por nivel sí se muestran. El mínimo es la constante `MIN_CALIBRATION_ANSWERS` del dominio de `progress`.

### 6. Autoexplicación

Explicar con palabras propias revela huecos de comprensión.

**En el sistema:**
- Los objetivos de nivel «comprender» o superior incluyen un ejercicio de explicación libre con autoevaluación guiada por checklist.
- La explicación libre aprobada es requisito de `mastered` **solo si el objetivo tiene `explainChecklist`** (ver «Escalera de dominio»).

### 7. Errores típicos (misconceptions)

Cada error frecuente tiene una causa conceptual concreta y necesita una intervención específica, no solo «incorrecto».

**En el sistema:**
- Cada distractor de un ejercicio de opción múltiple está vinculado a un error típico.
- Elegirlo muestra la explicación de ese error y queda registrado como evidencia del diagnóstico.

### 8. Prerrequisitos explícitos

No se puede comprender algo sin sus bases.

**En el sistema:**
- Los prerrequisitos se definen entre objetivos, con nivel: `obligatorio` o `recomendado`.
- Un objetivo se desbloquea cuando todos sus prerrequisitos obligatorios están al menos en nivel `solid`.
- Si el usuario falla repetidamente un objetivo, el planificador sugiere reforzar el prerrequisito más débil.

## Tarjetas

Una tarjeta es recuperación activa para definiciones y datos: se apuesta la confianza, se da vuelta y el usuario dice si la sabía. Como se corrige solo, es **evidencia débil**:

- Deja el objetivo en `practicing`; no cuenta para `solid` ni `mastered`.
- En FSRS un acierto vale como mucho `Good`.
- No entra en la calibración.
- Un error seguro crea un espejismo, pero un acierto autoevaluado no corrige espejismos ni errores típicos.
- Aparece al practicar y repasar; nunca en el sondeo, el diagnóstico ni el desafío mixto.

## Escalera de dominio

El dominio de un objetivo se calcula **solo a partir de evidencia** (eventos del diario), nunca por tiempo invertido.

| Nivel         | Condición                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------- |
| `unseen`      | Sin eventos.                                                                                 |
| `introduced`  | Hubo sondeo, se vio la explicación o el diagnóstico lo supuso o lo falló.                      |
| `practicing`  | Al menos un intento de práctica, o un acierto del diagnóstico sin pistas con confianza ≥ 2.  |
| `solid`       | 2 aciertos de aplicación sin pistas en sesiones distintas (no cuentan sondeo ni diagnóstico). |
| `mastered`    | `solid` + explicación libre autoevaluada aprobada (si el objetivo tiene `explainChecklist`) + acierto sin pistas en un repaso ≥ 7 días después del primer `solid`. |

**Cuándo se exige la explicación libre.** Solo cuando el objetivo tiene `explainChecklist`: sin checklist no hay con qué autoevaluar la explicación, y exigirla dejaría el objetivo trabado en `solid` para siempre. La regla 8 de `territory-format.md` obliga a que todo objetivo `understand` tenga checklist; en los `remember`, `apply` y `transfer` es opcional, y si no la tienen, `mastered` se alcanza con el repaso tardío. Aprobada significa todos los ítems marcados. Si al calcular el dominio el contenido no se puede leer, la explicación se exige igual: es preferible demorar un `mastered` que otorgarlo sin evidencia.

Además existe el estado transitorio **`fading`**: un objetivo `solid` o `mastered` cuya retención estimada por FSRS bajó del umbral. No baja el nivel: indica que necesita repaso.

Los umbrales concretos viven en el dominio de `progress` como constantes con nombre, no como números mágicos.

## Motivación: qué se premia y qué no

La gamificación tiene efectos reales pero modestos y muy dependientes del diseño (Sailer & Homner, 2020). El riesgo es que la gente optimice el número en vez de aprender.

**Se premia:** recuperar, acertar sin ayuda, corregir espejismos, repasar a tiempo, mejorar la calibración, completar desafíos mixtos.

**Nunca se premia:** tiempo en la app, cantidad de explicaciones leídas, clics, días de uso sin actividad de aprendizaje.

**No hay en el MVP:** rankings competitivos ni monedas canjeables.

La racha se mantiene con un umbral bajo (completar los repasos vencidos o una actividad corta) y admite pausas, para que no se transforme en ansiedad.

## Referencias

- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). *Improving students' learning with effective learning techniques.* Psychological Science in the Public Interest, 14(1).
- Rohrer, D., Dedrick, R. F., & Burgess, K. (2014). *The benefit of interleaved mathematics practice is not limited to superficially similar kinds of problems.* Psychonomic Bulletin & Review, 21(5).
- Rohrer, D., Dedrick, R. F., Hartwig, M. K., & Cheung, C.-N. (2020). *A randomized controlled trial of interleaved mathematics practice.* Journal of Educational Psychology, 112(1).
- Pan, S. C., & Sana, F. (2021). *Pretesting versus posttesting.* Journal of Experimental Psychology: Applied, 27(2).
- Butterfield, B., & Metcalfe, J. (2001). *Errors committed with high confidence are hypercorrected.* JEP: Learning, Memory, and Cognition, 27(6).
- Sailer, M., & Homner, L. (2020). *The gamification of learning: a meta-analysis.* Educational Psychology Review, 32.
- FSRS: https://github.com/open-spaced-repetition
