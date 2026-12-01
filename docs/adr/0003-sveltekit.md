# 0003 — SvelteKit como framework

- Estado: aceptado
- Fecha: 2026-12-01

## Contexto

La app es mayormente local (los datos están en el dispositivo), debe funcionar en celulares de gama media, ser instalable (PWA) y funcionar offline. El presupuesto de JavaScript inicial es de 100 KB gzip para la ruta de estudio.

## Decisión

Usar **SvelteKit con Svelte 5 (runes)** y TypeScript estricto.

## Consecuencias

**Se gana**
- Svelte compila los componentes a JavaScript mínimo, sin un runtime de framework pesado: más margen dentro del presupuesto.
- Reactividad fina con runes, sin re-renderizados de árbol completos.
- SvelteKit incluye rutas, prerenderizado, endpoints de servidor y soporte de service worker, sin librerías extra.
- Adaptadores para desplegar en Cloudflare, Vercel o como sitio estático.
- La arquitectura (dominio y casos de uso en TypeScript puro) no depende del framework: migrar la UI en el futuro no toca el núcleo.

**Se pierde**
- Ecosistema de componentes más chico que React.
- Los asistentes de IA a veces generan sintaxis de Svelte 4. Se mitiga con la regla explícita en `conventions.md` y con `svelte-check`.

## Mitigaciones acordadas

- El autor aprende los fundamentos de Svelte 5 y SvelteKit (tutorial oficial) en paralelo a que la IA avanza con el dominio, que es TypeScript puro.
- Lista de errores frecuentes de la IA en `conventions.md` y uso del MCP oficial de Svelte.
- Tailwind para estilos y shadcn-svelte / Bits UI como base de componentes, para conservar el flujo de trabajo del autor.

## Alternativas consideradas

- **Next.js / React:** ecosistema enorme y familiar, pero más JS en el cliente para una app cuyo estado es local; el modelo de servidor (RSC) aporta poco acá.
- **SolidJS / SolidStart:** performance comparable, pero ecosistema y metaframework menos maduros.
- **SPA con Vite:** simple, pero habría que resolver aparte el prerenderizado, el endpoint de sincronización y el service worker.
