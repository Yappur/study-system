# 0007 — Mapa 3D de islas con hexágonos de altura

- Estado: propuesto (a confirmar con la medición de la Etapa 2)
- Fecha: 2026-12-01

## Contexto

El mapa de una isla hoy es un SVG plano (`HexMap`). Se quiere que cada zona sea un hexágono con volumen, que su altura muestre la dificultad, que la niebla retroceda al explorar y que el compañero elegido camine por el mapa. El ADR 0006 limita el 3D a la elección de compañero y al fin de la expedición; este ADR lo amplía a la pantalla de la isla.

## Decisión

- **Solo la pantalla de la isla usa 3D.** El archipiélago, el perfil y la lección se dibujan con CSS y SVG, sin Three.js. Three y Threlte siguen cargándose con `import()`, en el mismo chunk que el compañero, así que el costo extra es solo el código de la escena del mapa.
- **Threlte sobre three**, sin `@threlte/extras`. Los hexágonos son prismas en un `InstancedMesh` (una llamada de dibujo), con cámara isométrica fija y selección por raycast.
- **La altura sale de datos que ya existen**: el nivel más exigente de los objetivos de la zona (recordar, comprender, aplicar, transferir) y su profundidad en los prerrequisitos. No se agrega un campo de dificultad al contenido.
- **Cinco estados de terreno**: no explorado, desbloqueado, en progreso, completado y dominado. «Dominado» requiere que la vista del mapa (`motivation`, solo lectura) distinga `mastered` de `solid`. «Se está borrando» se conserva como una variante agrietada.
- **Niebla**: planos de nube de cara a la cámara, una por hexágono oculto del frente de niebla, en un `InstancedMesh`. Al despejar una zona suben y se disuelven; el hexágono emerge.
- **Compañero en el mapa**: se carga el mismo GLB con meshopt y se mueve con animación procedural del cuerpo entero (reposo, salto en arco, celebración, descanso). No se modifican los modelos.
- **Tres niveles de calidad y un respaldo**: completo, reducido (sin deriva de niebla ni sombras) y el `HexMap` SVG actual, que se conserva para dispositivos sin WebGL, con poca memoria o con `prefers-reduced-motion`. Vista en lista siempre disponible por accesibilidad.
- **La lógica de aprendizaje no cambia.** La capa de motivación solo lee.

## Consecuencias

**Se gana**
- Un mapa con identidad propia, con progreso visible en altura, color y niebla.
- El 3D sigue fuera del JS inicial de todas las rutas.

**Se pierde / queda más difícil**
- Una escena más que mantener y medir en móviles de gama media.
- Hay que decidir y probar los umbrales de calidad.

## Alternativas consideradas

- **Isométrico solo con SVG o CSS**: sin dependencias nuevas, pero no hay selección con profundidad real, ni niebla volumétrica, ni mascota animada con luz.
- **Canvas 2D o PixiJS**: otra dependencia sin la iluminación de las mascotas 3D que ya están.
- **Mantener el mapa plano**: lo más liviano, pero no cumple el pedido de volumen y exploración.
