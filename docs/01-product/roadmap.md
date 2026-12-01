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

- [ ] `knowledge`: carga del territorio y consultas del grafo.
- [ ] `practice`: cinco tipos de ejercicio, pistas y errores típicos.
- [ ] `progress`: diario en IndexedDB y proyecciones.
- [ ] `review`: FSRS por objetivo.
- [ ] `study`: planificador y flujo de sesión.
- [ ] `motivation`: mapa con niebla, conquista y erosión, y racha.
- [ ] `assist`: «Seguir con tu IA».
- [ ] Territorio completo: trigonometría y vectores.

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
