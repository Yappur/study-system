# Alcance del MVP

## Objetivo del MVP

Demostrar que una persona puede aprender **un territorio real** con ATLAS ONE y retenerlo a los 30 días, y que la experiencia engancha lo suficiente como para volver.

## Territorio de prueba

**Matemática base: trigonometría y vectores.** Entre 25 y 35 conceptos y entre 60 y 90 objetivos. Se eligió porque:

- tiene prerrequisitos claros y verificables;
- los ejercicios se pueden corregir de forma determinista;
- es base para física, geofísica, gráficos y programación científica.

## Entra en el MVP

| Módulo       | Alcance                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| `knowledge`  | Un territorio cargado desde contenido estático. Grafo de prerrequisitos y vecindario.       |
| `practice`   | Tipos: `single_choice`, `numeric`, `short_text`, `ordering`, `explain`. Pistas. Errores típicos. |
| `progress`   | Diario en IndexedDB. Proyecciones de dominio y calibración.                                  |
| `review`     | FSRS por objetivo. Cola de vencidos.                                                        |
| `study`      | Planificador de sesión completo (reclamar, sondear, aprender, desafío mixto).               |
| `motivation` | Mapa del territorio con niebla, conquista y erosión. Racha con pausas.                      |
| `assist`     | Solo «Seguir con tu IA» (traspaso de prompt).                                               |
| `account`    | No entra. Todo es local.                                                                    |

Plataforma: PWA instalable, offline completo, en español.

## No entra en el MVP

- Cuentas y sincronización (fase 2).
- IA integrada del navegador (fase 3).
- Más de un territorio público.
- Editor de contenido dentro de la app (el contenido se crea en el repo).
- Logros, rankings y funciones sociales.
- Laboratorios de código o simulaciones.
- Importación de documentos.

## Criterios de éxito

| Criterio                    | Medición                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------- |
| Aprendizaje real            | ≥ 80 % de aciertos sin ayuda en ejercicios **nuevos** de objetivos `mastered`, 30 días después. |
| Retención de uso            | El usuario de prueba hace sesiones al menos 5 de cada 7 días durante 4 semanas.          |
| Calibración                 | La calibración mejora entre la semana 1 y la semana 4.                                  |
| Performance                 | Se cumple el presupuesto de `architecture.md` en un Android de gama media.               |
| Robustez                    | Una sesión completa funciona en modo avión.                                             |
