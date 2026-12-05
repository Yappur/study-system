# Experiencia de usuario (UX/UI)

Este documento manda sobre cualquier decisión visual o de interacción. La referencia visual exacta es `docs/01-product/ux/atlas-design.html` (el diseño exportado; se abre con un servidor estático). Si el HTML y este documento difieren, gana este documento.

## Principios

1. **Una acción principal por pantalla.** Siempre hay un único botón naranja grande. Todo lo demás es secundario.
2. **Cero jerga interna.** El usuario nunca ve: "objetivo", "meta", "territorio" como configuración, "proyección", "FSRS", "draft", "fases" numeradas. Ve: zonas, mapa, explorar, recuperar, expedición.
3. **Nada para configurar antes de estudiar.** Abrir la app y tocar "Explorar hoy" alcanza. La ruta se elige sola (ver "Comportamiento").
4. **Tu compañero explica el porqué.** Cada vez que el sistema hace algo que puede parecer raro (preguntar antes de enseñar, repetir un error), el compañero elegido lo explica en una frase.
5. **El mapa es recompensa, no menú.** Se mira y se celebra; no es el lugar donde se configura nada.

## Tokens de diseño

Se definen una sola vez en `shared/styles/app.css` (`@theme` de Tailwind). Prohibido usar otros colores.

| Token            | Valor     | Uso                                                   |
| ---------------- | --------- | ----------------------------------------------------- |
| `bg`             | `#0A1B4A` | Fondo de la app (mar profundo)                        |
| `bg-deep`        | `#081538` | Fondos hundidos                                       |
| `surface`        | `#112B66` | Paneles, hojas inferiores                             |
| `surface-2`      | `#183A7E` | Elementos dentro de paneles (stats, chips)            |
| `line`           | `#2A4A8F` | Bordes                                                |
| `grid`           | `#1C3A78` | Líneas de la grilla del mapa, separadores             |
| `sea-top` / `sea-mid` / `sea-deep` | `#2B7DE6` / `#1550B8` / `#0C2F7E` | Degradado del mar detrás del mapa |
| `text`           | `#FFF6E3` | Texto principal (crema)                               |
| `text-soft`      | `#D5E1FF` | Texto secundario largo                                |
| `muted`          | `#B9C7F2` | Etiquetas, texto auxiliar                             |
| `primary`        | `#FF7A3D` | Botón principal (coral), acentos                      |
| `primary-ink`    | `#2B0D00` | Texto sobre `primary`                                 |
| `primary-soft`   | `#FFA062` | Hover                                                 |
| `primary-edge`   | `#FFB48A` | Borde claro de elementos `primary`                    |
| `primary-depth`  | `#C4501A` | Relieve de 4 px del botón principal                   |
| `sun`            | `#FFC83D` | Progreso, XP, zona en progreso (con `sun-ink` `#3A2600` encima) |
| `leaf`           | `#4ED16B` | Zona completada (con `leaf-ink` `#0B3A1B` encima)     |
| `violet`         | `#9B7BFF` | Zona dominada                                         |
| `sand`           | `#F6E2AC` | Zona desbloqueada                                     |
| `mist`           | `#C5D0F0` | Zona bajo la niebla                                   |
| `progress`       | `#22D3C5` | Zonas en curso en listas, calibración                 |
| `progress-fill`  | `#0F5A6B` | Relleno de zonas en curso                             |
| `mirage`         | `#FF5C8A` | Espejismos (error con alta confianza)                 |
| `erode`          | `#8A5A3A` + rayado `#5A3720` | Zonas que se están borrando     |
| `fog-tile`       | `#0D2354` | Hexágonos bajo la niebla (mapa SVG de respaldo)       |

Los estados del terreno del mapa 3D (ADR 0007) usan `mist` (no explorado), `sand` (desbloqueado), `sun` (en progreso), `leaf` (completado) y `violet` (dominado); los laterales de cada prisma son la misma cara oscurecida.

- **Tipografía:** títulos en **Unbounded** (600–800, números y nivel incluidos), texto en **DM Sans** (400–700). Los archivos van dentro de la app (`@fontsource-variable`, solo latín) con `font-display: swap`, para que se vean sin red.
- **Radios:** botones y campos 16px, paneles 22px, chips 99px.
- **Relieve:** solo el botón principal lo tiene (4 px, `primary-depth`). El volumen lo aporta el mapa; nada de sombras ni brillos decorativos en el resto.
- **Botón principal:** 56px de alto, ancho completo en móvil, `primary` con texto `primary-ink`, 17px, DM Sans 700.
- **Área táctil mínima:** 44×44px.
- **Íconos:** SVG de trazo (2px, extremos redondeados), nunca emoji.

## Tu compañero

El usuario elige quién lo acompaña. Por defecto es Lupi. El compañero reemplaza a Lupi en toda la app: renders, frases y el pin del mapa.

| Personaje | Nombre | Rasgo |
| --------- | ------ | ----- |
| Erizo explorador con gafas y pañuelo naranja | **Lupi** | curioso, el de siempre |
| Sapo con boina naranja | **Paco** | sin apuro, "lo que aprendemos despacio, queda" |
| Carpincho con mandarina | **Mandi** | tranqui, "de a poco y todos los días" |

- Catálogo, nombres y frases: `shared/companion/catalog.ts`. Cada uno tiene su frase de presentación y sus frases para el sondeo, el refuerzo, el espejismo y el mensaje del día.
- Tono de todos: cercano, rioplatense, breve (máximo 2 líneas). Nunca culpa al usuario. Cambia la personalidad, no el porqué pedagógico. Ejemplos de Lupi:
  - "Dos zonas se están borrando y hay una nueva detrás de la niebla. ¿Vamos?"
  - "Todavía no viste este tema. Intentalo igual: equivocarte ahora te ayuda a recordarlo después."
  - "Tranqui: los errores que cometés muy seguro son los que mejor se aprenden. Te lo vuelvo a preguntar en unos días."
- **Dos formas de verlo** (ADR 0006):
  - **Render WebP** (`shared/companion/Companion.svelte`, props `size` y `mood: 'happy' | 'sad'`; triste = inclinado y algo apagado). Se usa en tamaños chicos: mapa, panel del día, avisos de la pregunta, respuesta, barra. Estas pantallas no cargan Three.js.
  - **3D** (`motivation/ui/CompanionView.svelte`): solo en la elección de compañero y en el fin de la expedición. Se carga diferido y nunca bloquea: primero se ve el render.
- El compañero elegido es una preferencia local del dispositivo (no un evento del diario): no se sincroniza.

## El mapa hexagonal

> **Mapa 3D (ADR 0007, Etapa 2):** la pantalla de la isla dibuja cada zona como un prisma hexagonal, más alto cuanto más difícil (nivel más exigente de sus objetivos y profundidad en los prerrequisitos), con cámara isométrica fija. Colores por terreno: no explorado `mist`, desbloqueado `sand`, en progreso `sun`, completado `leaf`, dominado `violet`; elegir una zona la eleva y abre su tarjeta. Se carga con `import()`. Sin WebGL2, con poca memoria, con ahorro de datos o si el contexto se pierde, se muestra el mapa SVG descrito abajo, que también usa estos colores. **Niebla 3D (Etapa 3):** cada zona bloqueada lleva dos nubes (un `InstancedMesh`) que se mecen apenas, a pocos cuadros por segundo y solo con la pantalla visible. Al volver a la isla con zonas que antes estaban bajo la niebla y ahora no (la comparación se guarda en `sessionStorage`, es solo de la vista), las nubes se disipan en ~0,7 s y el hexágono emerge desde abajo. Con movimiento reducido no hay deriva ni disipado: la niebla aparece ya despejada. **Compañero en el mapa (Etapa 4):** el GLB elegido se para en la zona en curso (o en la que elegís, si ya se puede pisar: nunca entra en la niebla) con su sombra. Los modelos no tienen esqueleto ni animaciones, así que todo es movimiento del cuerpo entero (`domain/pet-motion.ts`): respira, salta en arco de un hexágono al otro, celebra con dos saltos, una vuelta y un pulso en el suelo las zonas conquistadas desde la última visita, y a los 15 s sin tocar el mapa se agacha a descansar; a los 45 s se queda quieto y el mapa deja de redibujarse hasta que alguien lo toque. Hasta que el modelo carga se ve su render. Con movimiento reducido no salta ni respira.

- Grilla de hexágonos *pointy-top*, filas impares desplazadas medio hexágono. Cada **concepto** es una zona (un hexágono). Los hexágonos fuera del territorio se dibujan solo como contorno `grid` (mar sin cartografiar).
- La posición de cada concepto se calcula **de forma determinista** a partir del grafo de prerrequisitos (los conceptos raíz abajo a la izquierda; cada nivel de prerrequisitos se aleja). La función vive en el dominio de `motivation` y tiene test.
- **Estados** (derivados de `ObjectiveMastery` y `review`):

| Estado            | Cuándo                                         | Dibujo                                              |
| ----------------- | ---------------------------------------------- | --------------------------------------------------- |
| Conquistada       | Todos los objetivos del concepto ≥ `solid`     | Relleno `primary`, borde `primary-edge` (`#FFC08F`) |
| Se está borrando  | Conquistada pero con algún objetivo `fading`   | Relleno rayado `erode`, borde `primary` punteado    |
| En curso          | Algún objetivo `practicing`/`introduced`       | Relleno `progress-fill`, borde `progress`           |
| Por explorar      | Desbloqueada y sin evidencia                   | Relleno `surface`, borde `text` 60% punteado        |
| Bajo la niebla    | Bloqueada                                      | Relleno `fog-tile` + niebla encima                  |

- **Niebla real:** una capa SVG con `feTurbulence` (`fractalNoise`) + `feColorMatrix` que convierte el ruido en nubes blanco-azuladas, aplicada con una `mask` formada por los hexágonos bloqueados desenfocados (`feGaussianBlur`). Dos capas con distinta frecuencia que se desplazan lento (22s y 30s, `alternate`). Con `prefers-reduced-motion: reduce`, la niebla queda quieta.
- **El compañero** (su render WebP) marca en el mapa la zona en curso actual, con un halo `progress` que pulsa.
- La bandera marca la primera zona conquistada.
- **Leyenda** siempre visible debajo del mapa con los 4 estados.
- Tocar una zona abre una tarjeta clara (fondo `text`, texto `bg`) con: nombre, estado y "Necesitás: …" con los prerrequisitos y su ✓.
- Accesibilidad: el SVG tiene `role="img"` y un `aria-label` que resume el estado ("12 zonas conquistadas, 2 en curso…"). Existe una vista en lista accesible desde el mapa.
- Con más de ~40 zonas, el mapa permite hacer zoom y arrastrar (pinch/rueda), y abre centrado en la zona en curso. Pendiente: el primer territorio tiene 32.

## Pantallas

### 1. Bienvenida (solo la primera vez)
Mapa decorativo con niebla arriba, el compañero grande ("Hola, soy Lupi"), "Aprendé explorando", 3 pasos (Respondé · Entendé · Conquistá), selector de territorio con buscador y categorías (los no disponibles como "Próximamente") y "Empezar a explorar". Texto al pie: "Sin cuentas ni configuraciones. Tu progreso se guarda en este dispositivo."

"Empezar a explorar" lleva a **Elegí tu compañero** (pantalla 6) con el botón "Explorar con {nombre}" y "Volver". Recién ahí se guardan el territorio y el compañero.

**Archipiélago y filtro:** la lista de islas (y el selector de la bienvenida) tiene un buscador por título y resumen y un botón por categoría. Si nada coincide se avisa. El filtro no se guarda.

### 2. Mapa (inicio)
Arriba: "Tu territorio", nombre, barra de progreso "N de M zonas" y chip de racha. Centro: el mapa. Abajo: hoja con el compañero + su mensaje del día, 3 datos (para recuperar · zonas nuevas · minutos aprox.) y **"Explorar hoy"**. Navegación: Mapa y Perfil. En móvil no hay barra: Perfil se abre desde el avatar del compañero junto al chip de racha. Progreso se agrega cuando tenga contenido definido. La pausa de la racha se abre tocando el chip de racha.

### 3. Pregunta
- Arriba: botón salir (X), "Pregunta N de T" y **un indicador de 4 etapas con nombre**: Recuperar · Explorar · Aprender · Desafío. Las etapas que la sesión no tiene ese día se ocultan; nunca se muestran más de 4.
- Chip de contexto: "Zona nueva · {concepto}" (verde agua) o "Recuperando · {concepto}" (naranja).
- Tarjeta con el enunciado y, si existe, la imagen del ejercicio. Fórmulas con KaTeX.
- En el sondeo, el aviso del compañero sobre intentar sin saber.
- Respuesta según el tipo de ejercicio. En una tarjeta: confianza → «Dar vuelta» → «La sabía» o «No la sabía», sin pistas.
- "¿Qué tan seguro estás?" con 3 botones: **Estoy adivinando · Creo que sí · Estoy seguro**. Obligatorio antes de comprobar.
- Abajo: "Necesito una pista" (secundario) y **"Comprobar"**.

### 4. Respuesta

> **Etapa 5:** el acierto es una tarjeta `leaf` con el compañero que entra con un saltito (`pop`, 420 ms) y «¡Bien!»; la correcta se marca en `leaf`; el indicador de etapas es una barra de 10 px en `sun`; las pistas y la explicación van en `sun`; la opción elegida se resalta en `progress`. XP y niveles no existen en los datos y no se muestran.
- **Acierto:** tarjeta `progress`, "¡Bien!" + por qué es correcto en una línea. Pendiente: el formato del territorio todavía no tiene ese texto por ejercicio, así que hoy se muestra solo "¡Bien!".
- **Error:** tarjeta neutra con tu respuesta tachada, la correcta y la explicación del error típico detectado.
- **Espejismo** (error con "Estoy seguro"): tarjeta `mirage`, "Estabas seguro, pero no era así", explicación del error típico con apoyo visual si existe, y el compañero triste con su frase.
- Botones: "Preguntar a tu IA" (secundario, copia el prompt) y **"Entendido"**.

### 5. Fin de la expedición
El compañero en 3D (diferido; mientras carga, su render), mapa chico con las zonas ganadas brillando, "¡Expedición completada!", 4 datos (zonas conquistadas, recuperadas, respuestas correctas, racha), tarjeta de calibración en palabras ("Sabés lo que sabés" + barra; o "Necesitamos más respuestas para medirlo" si no hay datos suficientes), próxima expedición y **"Ver mi mapa"**.

### 6. Elegí tu compañero
Se llega desde la bienvenida (después de elegir territorio) y desde **Perfil** (que por ahora solo tiene esto, con el título "Tu compañero").
- Carrusel de un personaje por vez sobre fondo `bg-deep`: el compañero en 3D girando lento, flechas a los costados (44×44), puntos abajo y flechas del teclado.
- Arrastrar sobre el modelo lo hace girar; deslizar sobre el nombre y la frase cambia de personaje.
- Debajo: nombre (Unbounded 800), especie (`progress`, mayúsculas chicas) y su frase de presentación.
- Iluminación que combina con el azul marino: luz de cielo fría y suelo `bg`, luz principal cálida (`primary-soft`) y contraluz `progress` (`shared/companion/stage.ts`; el render WebP usa la misma).
- Botón principal: "Elegir a {nombre}" (en Perfil, "Seguir con {nombre}" si ya es el elegido; en la bienvenida, "Explorar con {nombre}").
- Con `prefers-reduced-motion: reduce` no gira solo; el arrastre sigue funcionando.

### 7. Diagnóstico inicial
- **Oferta:** en el inicio, mientras el territorio elegido no tiene ninguna evidencia, la hoja del compañero cambia: su frase de oferta, «¿Ya sabés algo de esto?», **«Ya sé algo»** (principal) y «Empiezo de cero» (secundario, va a la expedición). Con la primera respuesta registrada la oferta desaparece sola y vuelve «Explorar hoy».
- **Preguntas:** igual que la pantalla 3, pero sin indicador de etapas ni pistas; arriba «Diagnóstico · Pregunta N» (no hay total: el test es adaptativo, máximo 15). En la primera pregunta el compañero explica qué pasa («si acertás subo, si no, bajo a la base»).
- **Respuesta:** igual que la pantalla 4 (incluye el espejismo).
- **Cierre:** «¡Diagnóstico listo!», el mapa con las zonas que salieron de la niebla brillando, cuántas se despejaron, la frase del compañero (las va a repasar pronto para confirmarlas) y **«Ver mi mapa»**.
- Salir a mitad pide confirmación; lo respondido queda guardado.

## Cargas y skeletons

- Solo donde algo **realmente carga**: el modelo 3D de un compañero y la **primera** carga del territorio en el inicio. En ningún otro lado (la app es local: lo demás es instantáneo).
- Solo si la carga **supera 150 ms**: antes no se muestra nada, para que una carga rápida no parpadee (`shared/ui/Skeleton.svelte`).
- Mientras carga un modelo se ve su **render WebP con un shimmer suave** encima; al estar listo, el 3D aparece con un fundido corto.
- Al recargar datos del inicio (por ejemplo, después de pausar la racha) se sigue viendo la pantalla anterior: el skeleton es solo para la primera carga.
- El shimmer se queda quieto con `prefers-reduced-motion`. Un skeleton que representa la carga lleva `role="status"` y una etiqueta; los demás son decorativos.

## Comportamiento (reglas que la UI debe cumplir)

1. **Sin meta configurada:** "Explorar hoy" usa el territorio elegido en la bienvenida; dentro de él, el planificador elige solo. Fijar una zona como destino es opcional, desde la tarjeta de la zona ("Ir hacia acá").
2. **Ninguna pregunta se repite en una sesión**, ni con otra variante. Si un objetivo no tiene más ejercicios disponibles, ese paso se saltea.
3. **El conteo "Pregunta N de T"** corresponde a los pasos reales planificados; si un paso se saltea, T se ajusta.
4. Salir a mitad de una sesión pide confirmación y lo respondido queda guardado.

## Responsive

- Móvil primero (390px). Hasta 768px: una columna, navegación abajo.
- Desde 1024px: navegación arriba; el mapa ocupa el área principal y el panel del compañero, el botón y "En la expedición de hoy" van en una columna lateral de ~360px. Las pantallas de pregunta y respuesta se centran con ancho máximo de 560px.

## Movimiento

- Transiciones cortas (150–250ms) entre pasos de la sesión.
- Al conquistar una zona: el hexágono pasa a naranja con un brillo que pulsa 2 veces.
- Todo respeta `prefers-reduced-motion`.
