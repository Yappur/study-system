# Hoja de ruta

Cada fase termina con algo **usable**. No se arranca una fase sin cerrar la anterior.

## Fase 0 — Fundaciones ✔ (terminada el 2026-12-01)

- [x] Proyecto SvelteKit con TypeScript estricto, Biome, Vitest, Playwright y dependency-cruiser.
- [x] Estructura de carpetas de `project-structure.md` con los 8 módulos vacíos y sus `index.ts`.
- [x] `shared/kernel`: `Result`, identificadores, `Clock`, `IdGenerator`.
- [x] Esquema del territorio (Valibot) y scripts `content:validate` y `content:build`.
- [x] Reglas de arquitectura en `pnpm check`.
- [x] Service worker básico y manifest PWA.

**Terminado cuando:** `pnpm check` y `pnpm test` pasan, y un territorio de ejemplo valida y se publica.

## Fase 1 — MVP de estudio ← estado actual

- [x] `knowledge`: carga del territorio y consultas del grafo (núcleo sin UI).
- [x] `practice`: cinco tipos de ejercicio, pistas y errores típicos (núcleo sin UI).
- [x] `progress`: diario en IndexedDB y proyecciones (núcleo sin UI).
- [x] `review`: FSRS por objetivo (núcleo sin UI).

  El núcleo de aprendizaje (bloque B) quedó terminado el 2026-12-01. Guía de lectura: `docs/05-learning/fase-1-nucleo.md`.

- [x] `study`: planificador y flujo de sesión, con su UI.
- [x] `motivation`: mapa con niebla, conquista y erosión, vista en lista y racha.
- [x] `assist`: «Seguir con tu IA».
- [x] App usable: rutas `/`, `/study` y `/map/[territoryId]`, offline completo y e2e de una sesión sin red.

  La app (bloque C) quedó terminada el 2026-12-01. Las páginas no se renderizan en el servidor: son un cascarón que el service worker guarda. JS de `/study`: 110,6 KB gzip en total, con ts-fsrs diferido incluido (presupuesto: 100 KB de JS inicial). Pendiente: poner `modules.md` al día con las APIs de `study`, `motivation` y `assist`.

- [x] Diseño de `ux.md` aplicado: bienvenida, mapa hexagonal por concepto con niebla, pregunta, respuesta y fin de la expedición, con Lupi. Fuentes dentro de la app.
- [ ] Territorio completo: trigonometría y vectores.

  Contenido generado y validado (32 conceptos, 68 objetivos, 251 ejercicios), en `draft` hasta la revisión humana. Los objetivos `understand` tienen 2 ejercicios para responder: como las preguntas no se repiten, esas expediciones quedan cortas. JS inicial de `/study`: 109,2 KB gzip (presupuesto: 100 KB); KaTeX (75 KB) se carga diferido con la primera fórmula.

**Terminado cuando:** se cumplen los criterios de `mvp-scope.md` con al menos un usuario real durante 4 semanas.

## Fase 2 — Cuentas y sincronización

- Autenticación opcional.
- Sincronización del diario entre dispositivos.
- Exportación e importación del diario (JSON) para que los datos no queden atrapados.

## Fase 3 — IA en el dispositivo

- Detección de la IA integrada del navegador.
- «Explicámelo de otra forma» y corrección orientativa de explicaciones libres, siempre marcadas como orientativas.

## Fase 4 — Catálogo

- 3 a 5 territorios conectados entre sí (por ejemplo: álgebra, física I, programación en Python).
- Rutas que cruzan territorios.
- Votación de los próximos territorios por parte de los usuarios.

## Fase 5 — Exploración

- Laboratorios interactivos (Python en el navegador, simulaciones).
- Logros y funciones sociales cooperativas (mapas compartidos).
- Evaluar un plan pago con tutor IA del lado del servidor.
