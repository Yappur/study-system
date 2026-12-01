# Creación de contenido

El contenido es el producto. Un territorio mal hecho enseña mal aunque el código sea perfecto. Por eso la creación tiene un proceso fijo.

## Ciclo de vida

```
draft  ──(valida + revisión humana)──►  reviewed  ──(prueba con un estudiante)──►  published
```

| Estado      | Quién lo pone              | Visible en la app       |
| ----------- | -------------------------- | ----------------------- |
| `draft`     | La IA al generar           | Solo en desarrollo      |
| `reviewed`  | El autor, tras el checklist | Solo en desarrollo     |
| `published` | El autor, tras probarlo    | Sí                      |

## Proceso

### 1. Diseñar el mapa (antes de escribir contenido)

Con la skill `crear-territorio`, pedile a Claude Code **solo la estructura**: conceptos, objetivos y prerrequisitos. Revisala antes de seguir:

- ¿La granularidad es correcta? Un objetivo debe poder evaluarse con un ejercicio de 1 a 3 minutos.
- ¿Los prerrequisitos obligatorios son realmente obligatorios? Si se puede entender sin eso, es `recommended`.
- ¿Faltan bases? Recorré el grafo desde las raíces y preguntá «¿alguien sin esto entiende lo siguiente?».

### 2. Generar por concepto

Generá el contenido **de a un concepto por vez**: explicaciones, errores típicos y ejercicios. Así la revisión es manejable y la calidad no se degrada en contextos largos.

### 3. Validar

```bash
pnpm content:validate
```

Corregí todos los errores antes de revisar a mano.

### 4. Revisión humana (checklist)

Por cada concepto:

- [ ] Las explicaciones son correctas. Verificá fórmulas y definiciones contra la fuente.
- [ ] La analogía dice dónde deja de funcionar (`limits`).
- [ ] Cada error típico es real: es algo que los estudiantes efectivamente hacen.
- [ ] Los ejercicios evalúan el objetivo y no otra cosa.
- [ ] Hay variedad: no son el mismo ejercicio con otros números.
- [ ] Las pistas guían sin regalar la respuesta.
- [ ] Al menos un ejercicio por objetivo `transfer` presenta un contexto que no aparece en la explicación.
- [ ] El lenguaje es claro para alguien que nunca vio el tema.

### 5. Probar con un estudiante

Antes de publicar, alguien que no conoce el tema hace al menos dos sesiones. Registrá qué ejercicios confundieron por cómo están escritos (no por dificultad) y corregilos.

## Fuentes

- Cada territorio declara sus `sources`.
- Las definiciones formales y fórmulas se verifican contra al menos una fuente declarada.
- No se copia texto de fuentes con derechos de autor: se explica con palabras propias y se cita.

## Versionado

- Cambios que no alteran ids (corregir texto, agregar ejercicios) suben `version`.
- Eliminar un objetivo: marcarlo `deprecated: true`, nunca borrarlo.
- Cambios grandes de estructura requieren nota en el PR explicando el impacto en usuarios con progreso.
