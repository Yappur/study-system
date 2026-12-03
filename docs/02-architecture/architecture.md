# Arquitectura

## Resumen

ATLAS ONE es una **aplicación local-first** organizada en **módulos verticales** y, dentro de cada módulo, en **capas de Clean Architecture**.

```
┌──────────────────────────── Dispositivo del usuario ────────────────────────────┐
│                                                                                 │
│   UI (Svelte) ──► Casos de uso (application) ──► Dominio (TypeScript puro)      │
│                          │                                                      │
│                          ▼ puertos                                              │
│                  Adaptadores (infrastructure)                                   │
│                   ├── IndexedDB (diario y cachés)                               │
│                   ├── Contenido estático (JSON de territorios, cacheado offline)│
│                   ├── FSRS                                                      │
│                   └── IA del navegador / traspaso a chat (opcional)             │
│                                                                                 │
└───────────────────────────────┬─────────────────────────────────────────────────┘
                                │ solo sincronización (opcional)
                                ▼
                  ┌───────────────────────────────┐
                  │ Servidor: auth + diario (Postgres) │
                  └───────────────────────────────┘
```

## Capas y regla de dependencias

```
ui  ──►  application  ──►  domain
              ▲
              │ implementa puertos
       infrastructure
```

| Capa              | Contiene                                                           | Puede importar                              | Nunca importa                       |
| ----------------- | ------------------------------------------------------------------ | ------------------------------------------- | ----------------------------------- |
| `domain`          | Entidades, value objects, reglas puras, eventos de dominio.        | `shared/kernel`, su propio `domain`.        | Svelte, Dexie, `fetch`, librerías con efectos, otras capas. |
| `application`     | Casos de uso y **puertos** (interfaces que necesitan).             | `domain`, `shared/kernel`, APIs públicas de otros módulos. | `infrastructure`, `ui`, Svelte. |
| `infrastructure`  | Adaptadores que implementan puertos: Dexie, FSRS, HTTP, IA.        | `application` (puertos), `domain`, librerías externas. | `ui`.                             |
| `ui`              | Componentes Svelte y estado de presentación del módulo.            | `application` del módulo, `shared/ui`.      | `infrastructure` directamente.      |

Las **rutas** de SvelteKit (`src/routes`) son delgadas: solo componen componentes de `ui` y obtienen los casos de uso desde la raíz de composición.

### Raíz de composición

`src/lib/composition/` es el **único lugar** donde se crean los adaptadores y se inyectan en los casos de uso. No se usa contenedor de inyección de dependencias: es una función que arma objetos a mano. Para tests se arma otra composición con adaptadores en memoria.

### Excepciones a la regla de dependencias

Son las únicas, y `.dependency-cruiser.cjs` las aplica tal cual. Agregar otra requiere un ADR.

| Excepción | Qué permite | Por qué |
| --------- | ----------- | ------- |
| **Valibot en `knowledge/domain`** | El dominio de `knowledge` (y solo ese) puede importar `valibot`. | El esquema del territorio es la definición de las entidades de contenido; con Valibot los tipos se infieren del esquema y no se escriben dos veces. Valibot es puro (sin efectos ni I/O) y modular. El resto de los dominios sigue sin dependencias externas. |
| **`src/lib/composition/`** | Puede importar archivos internos de los módulos (`application/`, `infrastructure/`). | Es la raíz de composición: su trabajo es instanciar adaptadores e inyectarlos en los casos de uso, y los adaptadores no forman parte de la API pública del módulo. |
| **`scripts/content/`** | Puede importar `modules/knowledge/domain/` directamente. | Los scripts de contenido corren en build (no en la app) y validan contra el mismo esquema que usa la app (`territory-format.md`). Solo pueden leer ese dominio; cualquier otro módulo, por su `index.ts`. |

Además, solo las rutas, `hooks` y los tests pueden importar desde `composition/`.

## Comunicación entre módulos

1. **Por API pública:** un módulo llama funciones exportadas en el `index.ts` de otro. Ese `index.ts` solo exporta casos de uso, tipos públicos y componentes de UI pensados para uso externo.
2. **Por el diario de eventos:** `progress` es la fuente de verdad. `review` y `motivation` derivan su estado de los eventos que publica `progress`. No hay bus de eventos genérico: `progress` expone una suscripción tipada.

## Local-first y diario de eventos

- Todo lo que hace el usuario se registra como un **evento inmutable** en IndexedDB (ver `data-model.md`).
- Los estados (dominio por objetivo, estado FSRS, racha) son **proyecciones**: se calculan a partir de los eventos y se guardan en caché para que la lectura sea instantánea.
- Si una proyección se corrompe o cambia su regla, se recalcula desde el diario.
- La sincronización (fase 2) envía y recibe eventos. Como son inmutables y tienen identificador único (UUIDv7), fusionar dispositivos es una unión sin conflictos.

## Contenido

- Los territorios viven en `content/territories/` como JSON versionados en el repo.
- `content:build` valida, **genera las variantes de los ejercicios numéricos en tiempo de build** y publica archivos estáticos por territorio.
- La app carga cada territorio de forma diferida y el service worker lo cachea. En tiempo de ejecución no hay librerías de matemática simbólica.

## IA

- No hay llamadas a APIs de IA pagas.
- El módulo `assist` detecta capacidades en tiempo de ejecución y ofrece mejoras solo si existen.
- Ningún caso de uso fuera de `assist` depende de que haya IA.

## Presupuesto de performance

Medido en un Android de gama media con 4G y build de producción:

| Métrica                                     | Límite             |
| ------------------------------------------- | ------------------ |
| JS inicial de la ruta de estudio (gzip)     | ≤ 100 KB           |
| LCP                                         | ≤ 2,0 s            |
| INP                                         | ≤ 200 ms           |
| Feedback al responder un ejercicio          | ≤ 50 ms (local)    |
| Tamaño de un territorio publicado (gzip)    | ≤ 300 KB           |
| Inicio en frío offline (app ya instalada)   | ≤ 1,5 s            |

Reglas que lo hacen posible:

- Responder un ejercicio nunca toca la red.
- Las proyecciones se actualizan de forma incremental con cada evento nuevo; el recálculo completo es solo para recuperación.
- El mapa se renderiza en SVG mientras haya ≤ 300 nodos visibles. Pasar a Canvas o WebGL requiere un ADR y una medición que lo justifique.
- Las rutas y los territorios se cargan de forma diferida.
- **Mapa de la isla en 3D, diferido y con respaldo** (ADR 0007): prismas en un `InstancedMesh`, renderizado a demanda y el mapa SVG como respaldo en dispositivos sin WebGL2, con poca memoria o con ahorro de datos.
- **3D solo diferido** (ADR 0006): Three.js y Threlte se cargan con `import()` y solo en la bienvenida, la elección de compañero (Perfil) y el fin de la expedición, sin bloquear la interacción: mientras tanto se ve el render WebP. Ninguna ruta los tiene en su JS inicial; el resto de las pantallas usa el WebP.
- La raíz de composición importa los casos de uso por su archivo interno, no por el `index.ts` del módulo: los `index.ts` exportan componentes Svelte y meterían toda esa UI en el JS inicial de cada ruta.
- Dexie y ts-fsrs se cargan con `import()` al armar la app (`composition/dexie-stores.ts`, ADR 0005): están fuera del JS inicial y se descargan en paralelo.
- Medición del 2026-12-01 (JS inicial, gzip): `/study` 74,8 KB, Perfil 75,8 KB, inicio 82,9 KB.

## Seguridad y privacidad

- Sin cuenta, ningún dato sale del dispositivo.
- Con cuenta, el servidor guarda solo el diario de eventos del usuario y lo necesario para autenticar.
- El contenido de los territorios es estático y revisado: no se renderiza HTML arbitrario. El texto enriquecido se limita a Markdown y fórmulas, con un sanitizador.
- Los datos del usuario nunca se envían a servicios de IA de forma automática. El traspaso a un chat externo es explícito y lo hace el usuario.
