# 0006 — Compañero en 3D, diferido, con Threlte

- Estado: aceptado; ampliado por el ADR 0007 (mapa 3D)
- Fecha: 2026-12-01

## Contexto

Lupi deja de ser la única mascota: el usuario elige su compañero entre tres personajes (erizo, sapo y carpincho) y lo ve en 3D. Three.js pesa mucho más que todo el presupuesto de JS inicial de la ruta de estudio (100 KB gzip, `architecture.md`).

Medición del 2026-12-01 (build de producción, gzip):

| Qué | Peso |
| --- | ---- |
| Modelos `.glb` originales (3) | 1511 KB |
| Modelos comprimidos con meshopt (`gltf-transform optimize`) | 421 KB (carpincho 93 · erizo 139 · sapo 189) |
| Renders WebP 256×256 (3) | ~43 KB en total |
| Chunk diferido del 3D (three + Threlte + escena) | 210 KB |
| JS inicial de `/study` antes de este cambio | 109,3 KB |
| JS inicial de `/study` después | 105,4 KB (74,8 KB al diferir también Dexie, ADR 0005) |

## Decisión

- **3D solo en tres lugares**: la elección de compañero (bienvenida y Perfil) y el fin de la expedición. Siempre por `import()` dinámico desde `motivation/ui/CompanionView.svelte`; ninguna ruta lo tiene en su JS inicial.
- **Nunca bloquea**: primero se ve el render WebP del personaje; el 3D aparece encima cuando está listo. Si falla, queda el render.
- **Threlte** (`@threlte/core`) para la escena en Svelte 5. El modelo se carga con `GLTFLoader` + `MeshoptDecoder` de three; no se usa `@threlte/extras` (no hace falta para un modelo y una cámara fija).
- **Assets**: `pnpm models:build` comprime `content/companions/*.glb` con meshopt y genera un render WebP de frente con fondo transparente (Chromium sin pantalla vía Playwright, misma luz que la app: `shared/companion/stage.ts`). Se corre a mano cuando cambia un modelo; el resultado va a `static/companions/`, se versiona (el servidor de deploy no tiene Chromium) y el service worker lo precachea: funciona sin red.
- **El resto de la app usa el WebP**: mapa, avisos del compañero, pregunta, respuesta. Esas pantallas no importan Three.
- **El compañero elegido es una preferencia local, no un evento.** Va en la tabla `meta` de la base de `progress` (puerto `PreferenceStore`). Es una excepción explícita a la regla 5 de `AGENTS.md`: no es progreso, no cambia nada del aprendizaje, no se sincroniza y perderlo solo vuelve a Lupi.
- **La raíz de composición importa los casos de uso por su archivo interno**, no por el `index.ts` del módulo: los `index.ts` también exportan componentes Svelte, que no se pueden descartar del bundle, y metían la UI de motivation en el JS inicial de todas las rutas.

## Consecuencias

**Se gana**
- Elegir y ver el compañero en 3D sin tocar el JS inicial de ninguna ruta.
- Pantallas de estudio igual de livianas: una imagen de ~15 KB.

**Se pierde / queda más difícil**
- Unos ~450 KB de binarios en el repo, que hay que regenerar a mano (necesita el Chromium de Playwright).
- La primera vez que se abre una pantalla con 3D se bajan ~210 KB de JS y el modelo (93–189 KB). Ya quedan en el caché del service worker.
- Con solo este cambio `/study` seguía arriba del presupuesto (105,4 KB, exceso previo). Se resolvió difiriendo Dexie (ADR 0005, actualización): 74,8 KB.

## Alternativas consideradas

- **`<model-viewer>`**: un web component listo, pero también trae Three.js y estilos propios; Threlte se integra con Svelte y con el resto del stack.
- **Solo renders, sin 3D**: lo más liviano, pero no permite girar al personaje, que es el pedido.
- **Draco en lugar de meshopt**: comprime algo más la geometría, pero su decodificador WASM pesa más y meshopt ya está dentro de three.
- **Guardar el compañero como evento del diario**: lo sincronizaría entre dispositivos, pero mezcla una preferencia cosmética con el registro del aprendizaje.
