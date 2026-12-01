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
- **Dexie va en el JS inicial**: el diario hace falta desde la primera respuesta. Quedan unos 65 KB gzip para Svelte, la app y el resto de la ruta de estudio.
- En el bloque C (app) se mide el bundle real de la ruta de estudio. Si se pasa del presupuesto, la primera opción es diferir la apertura de Dexie hasta la primera interacción, no cambiar de librería.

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
