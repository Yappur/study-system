# Stack tecnológico

Criterios de elección, en orden: **performance en dispositivos modestos**, **simplicidad**, **costo cero de operación** y **madurez**.

Al inicializar el proyecto se usa la **última versión estable** de cada herramienta. Este documento no fija versiones; `package.json` sí.

## Aplicación

| Necesidad                  | Elección                                   | Por qué                                                                                      | Descartado                                   |
| -------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Framework                  | **SvelteKit + Svelte 5 (runes)**           | Compila a JS mínimo sin runtime pesado; SSR y prerenderizado; service worker integrado. Ver ADR 0003. | Next.js (más JS en el cliente para una app mayormente local), SPA pura con Vite (perdés prerender y rutas de servidor). |
| Lenguaje                   | **TypeScript** en modo `strict`            | El dominio es el corazón del sistema y necesita tipos fuertes.                               | —                                            |
| Persistencia local         | **Dexie** (sobre IndexedDB)                | API simple, índices, transacciones y consultas reactivas. Pesa 35 KB gzip y se carga diferido, fuera del JS inicial (ADR 0005).        | localStorage (sin índices ni capacidad), SQLite en WASM (más pesado de lo necesario). |
| Repaso espaciado           | **ts-fsrs**                                | Implementación oficial de FSRS en TypeScript. Se carga de forma diferida (ADR 0005).         | Implementación propia.                       |
| Validación de esquemas     | **Valibot**                                | Mismo modelo mental que Zod pero modular: solo se empaqueta lo que se usa.                   | Zod (bundle más grande).                     |
| Render del mapa            | **SVG** con Svelte                         | Suficiente hasta ~300 nodos visibles; accesible y sencillo.                                  | Canvas o PixiJS (solo si una medición lo justifica). |
| Offline / PWA              | **Service worker de SvelteKit**            | Integrado, sin librerías extra.                                                              | Workbox (innecesario a esta escala).         |
| Compañero en 3D            | **Threlte** (`@threlte/core`) sobre **three**, con modelos comprimidos con meshopt | Three.js integrado con Svelte 5. Se carga solo con `import()` en la elección de compañero y el fin de la expedición (ADR 0006). | `<model-viewer>` (trae Three igual y estilos propios), Draco (decodificador más pesado). |
| Fórmulas                   | **KaTeX**, cargado de forma diferida       | Render rápido de fórmulas; solo se carga en vistas que lo necesitan.                         | MathJax (más pesado).                        |
| Estilos                    | **Tailwind CSS v4** (plugin de Vite) con tokens en `@theme` | Cero runtime (genera CSS en build), conocido por el autor y por la IA. Se agrega con `npx sv add tailwindcss`. | CSS puro con variables (válido, pero más lento de escribir para el autor). |
| Componentes base           | **Bits UI / shadcn-svelte** (solo los componentes que se usen, copiados al proyecto) | Accesibles, sin estilos impuestos, se integran con Tailwind. | Librerías de componentes completas (peso y estilos ajenos). |
| Íconos                     | **@lucide/svelte**                          | Mismos íconos que lucide-react; se importan de a uno.                                         | —                                            |
| Fuentes                    | **@fontsource-variable** (Unbounded y DM Sans), solo el subconjunto latino | Los archivos van dentro de la app y el service worker los guarda: se ven sin red y sin pedirle nada a Google. | Google Fonts (sin red se pierden y suman un tercero). |

Las fuentes pasaron a **Unbounded** (títulos) y **DM Sans** (texto), también con `@fontsource-variable` y solo el subconjunto latino. Animación: primero las transiciones nativas de Svelte 5 y CSS; **Motion** solo si un gesto o una física no se resuelve bien con eso. El mapa 3D usa Threlte y three como el compañero (ADR 0007).

## Servidor (fase 2)

| Necesidad          | Elección                                    | Por qué                                                       |
| ------------------ | ------------------------------------------- | ------------------------------------------------------------- |
| Base de datos      | **Neon (Postgres serverless)**              | Plan gratuito, driver HTTP apto para entornos serverless.     |
| ORM / SQL          | **Drizzle**                                 | Liviano, tipado y cercano a SQL; sin motor de consultas pesado. |
| Autenticación      | **Better Auth**                             | Funciona con SvelteKit y Drizzle; datos en tu propia base.    |
| Hosting            | **Cloudflare Pages/Workers** (adapter de SvelteKit) | Estáticos en CDN sin costo por ancho de banda; funciones en el edge. |

El servidor solo tiene dos responsabilidades: autenticar y guardar o entregar eventos del diario.

### Backend dentro de SvelteKit

No hay un backend separado: el servidor vive en el mismo proyecto.

| En Next.js (App Router)          | En SvelteKit                                  | Uso en ATLAS ONE                                  |
| -------------------------------- | --------------------------------------------- | ------------------------------------------------- |
| `app/api/x/route.ts` (Route Handler) | `src/routes/api/x/+server.ts` (exporta `GET`, `POST`, ...) | `api/sync/+server.ts`: subir y bajar eventos. |
| Server Components que cargan datos | `+page.server.ts` → función `load`          | Poco uso: los datos del usuario están en el cliente. |
| Server Actions                   | `+page.server.ts` → `export const actions` + `use:enhance` | Formularios de cuenta, si hacen falta.   |
| `middleware.ts`                  | `src/hooks.server.ts` → `handle`              | Handler de Better Auth y sesión en `event.locals`. |
| Variables de entorno de servidor | `$env/static/private` (solo en archivos `.server` o `+server.ts`) | Credenciales de Neon y de auth.  |

Regla: los `+server.ts` y `+page.server.ts` son **delgados**: validan la entrada, llaman un caso de uso obtenido de `src/lib/composition/server.ts` y devuelven la respuesta. No contienen lógica de negocio.

## Equivalencias de librerías React → Svelte

Las librerías que no dependen de React (Valibot/Zod, Dexie, Drizzle, Prisma, Better Auth, date-fns, GSAP, Three.js, Lenis, ts-fsrs) se usan igual. Las de React tienen equivalente:

| React                    | Svelte                                         |
| ------------------------ | ---------------------------------------------- |
| shadcn/ui                | shadcn-svelte (basado en Bits UI)              |
| lucide-react             | @lucide/svelte                                 |
| react-hook-form          | Superforms (+ Formsnap)                        |
| TanStack Query           | @tanstack/svelte-query                         |
| framer-motion            | transiciones nativas de Svelte (`svelte/transition`, `svelte/motion`) o GSAP |
| React Flow               | Svelte Flow (@xyflow/svelte)                   |
| react-three-fiber        | Threlte                                        |
| sonner                   | svelte-sonner                                  |

Antes de instalar una librería de UI, verificá que tenga soporte para **Svelte 5**.

## Contenido

| Necesidad                       | Elección                                     |
| ------------------------------- | -------------------------------------------- |
| Formato                         | JSON por territorio, validado con Valibot.   |
| Variantes de ejercicios numéricos | Generadas en build con **mathjs** (solo dependencia de desarrollo). |
| Modelos de los compañeros | **@gltf-transform/cli** (`optimize --compress meshopt`, solo desarrollo) y renders WebP con el Chromium de **Playwright** (`pnpm models:build`). |
| Creación                        | Claude Code con la skill `crear-territorio`. |
| Ejecutar los scripts de contenido | **tsx** (solo desarrollo): corre TypeScript en Node sin compilar antes y entiende el alias `#lib`. |

## IA (opcional, sin costo)

| Uso                                  | Mecanismo                                                     |
| ------------------------------------ | ------------------------------------------------------------- |
| Crear contenido                      | Claude Code, en el repo, antes de publicar.                   |
| Mejoras en el dispositivo (fase 3)   | IA integrada de Chrome (Prompt API), con detección de capacidad. |
| Tutor conversacional                 | Traspaso de prompt a un chat externo elegido por el usuario.  |

## Calidad

| Herramienta            | Uso                                                       |
| ---------------------- | --------------------------------------------------------- |
| **Vitest**             | Tests de dominio y casos de uso.                          |
| **Playwright**         | Tests end-to-end, incluido el modo offline.               |
| **Biome**              | Formato y lint de TypeScript, JSON y el `<script>` de los `.svelte` (no Markdown ni CSS). Prohíbe `any`. |
| **svelte-check**       | Tipos en componentes Svelte (falla también ante advertencias). El service worker se chequea aparte con `tsc` porque usa tipos de WebWorker. |
| **fake-indexeddb**     | IndexedDB en memoria para los tests de contrato de los adaptadores Dexie (solo desarrollo). |
| **@types/node**        | Tipos de Node para `scripts/` y la configuración. dependency-cruiser impide importar módulos de Node desde el dominio. |
| **dependency-cruiser** | Regla de dependencias entre capas y módulos.              |
| **pnpm**               | Gestor de paquetes.                                       |

## Reglas para agregar dependencias

1. Antes de agregar una dependencia de producción, comprobá que no se resuelve en menos de ~50 líneas propias y claras.
2. Medí su impacto en el bundle. Si suma más de 10 KB gzip a la ruta de estudio y cuesta mucho revertirla, necesita un ADR; si no, alcanza con la línea de este documento.
3. Registrala en este documento con su motivo.
4. Las dependencias que tocan el dominio están prohibidas: el dominio es TypeScript puro. Única excepción: **Valibot** en `modules/knowledge/domain` para el esquema del territorio (ver `architecture.md` → «Excepciones a la regla de dependencias»).
