# 0005 — Dexie y ts-fsrs dentro del presupuesto de performance

- Estado: aceptado
- Fecha: 2026-12-01

## Contexto

`stack.md` ya eligió **Dexie** (persistencia local) y **ts-fsrs** (repaso espaciado), pero su regla 2 pide un ADR para toda dependencia que sume más de 10 KB gzip a la ruta de estudio. El presupuesto de JS inicial de esa ruta es de 100 KB gzip (`architecture.md`).

Medición del 2026-12-01 (build de producción minificado con Vite, solo lo que usa el proyecto):

| Dependencia      | Minificado | gzip    |
| ---------------- | ---------- | ------- |
| `dexie` 4.4      | 133,4 KB   | 35,3 KB |
| `ts-fsrs` 6.0 (`DefaultScheduler`, FSRS-7) | 73,4 KB | 17,0 KB |

## Decisión

- **Se mantienen las dos.** Reemplazarlas por código propio contradice `stack.md` (FSRS propio quedó descartado; IndexedDB a mano exige reescribir índices, transacciones y migraciones).
- **ts-fsrs se carga de forma diferida.** El adaptador `createTsFsrsScheduler` ya es asíncrono y hace `await import('ts-fsrs')`, así que queda en su propio chunk y no cuenta en el JS inicial. Se descarga en paralelo mientras la app abre la base local.
- ~~**Dexie va en el JS inicial**~~ (reemplazado: ver «Actualización 2026-12-01»).
- En el bloque C (app) se mide el bundle real de la ruta de estudio. Si se pasa del presupuesto, la primera opción es diferir la apertura de Dexie hasta la primera interacción, no cambiar de librería.

### Actualización 2026-12-01: Dexie también se difiere

La medición del bloque del compañero dio 105,4 KB gzip de JS inicial en `/study`. Se aplicó la salida prevista arriba: los adaptadores de Dexie se agrupan en `composition/dexie-stores.ts` y `browser.ts` los pide con `import()` al armar la app, en paralelo con ts-fsrs. Dexie queda en su propio chunk (30,7 KB gzip) y `/study` baja a **74,8 KB**. El service worker precachea el chunk, así que sin red no hay espera extra; con red, la base se abre una ida y vuelta más tarde que antes.

## Consecuencias

**Se gana**
- Persistencia y algoritmo de repaso probados, con tests de contrato que permiten reemplazarlos (memoria ↔ real) sin tocar los casos de uso.
- ts-fsrs fuera del camino crítico del arranque.

**Se pierde / queda más difícil**
- Dexie consume un tercio del presupuesto de JS inicial: el resto de la ruta de estudio tiene que ser austero.
- Crear el planificador es asíncrono: la raíz de composición tiene que esperarlo antes de aplicar respuestas.

## Alternativas consideradas

- **`idb` (envoltorio mínimo de IndexedDB, ~1 KB):** mucho más liviano, pero sin consultas por índice compuestas ni manejo de versiones tan simple. Se reconsidera si el presupuesto no cierra.
- **API clásica de ts-fsrs (`fsrs().next`)**: está marcada como obsoleta en la versión 6; construir sobre ella obligaría a migrar pronto.
- **Cargar ts-fsrs en el JS inicial:** más simple, pero gasta 17 KB del presupuesto en algo que no hace falta para mostrar la primera pantalla.
