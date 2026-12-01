# Experiencia de usuario (UX/UI)

Este documento manda sobre cualquier decisión visual o de interacción. La referencia visual exacta es `docs/01-product/ux/atlas-design.html` (el diseño exportado; se abre con un servidor estático). Si el HTML y este documento difieren, gana este documento.

## Principios

1. **Una acción principal por pantalla.** Siempre hay un único botón naranja grande. Todo lo demás es secundario.
2. **Cero jerga interna.** El usuario nunca ve: "objetivo", "meta", "territorio" como configuración, "proyección", "FSRS", "draft", "fases" numeradas. Ve: zonas, mapa, explorar, recuperar, expedición.
3. **Nada para configurar antes de estudiar.** Abrir la app y tocar "Explorar hoy" alcanza. La ruta se elige sola (ver "Comportamiento").
4. **Lupi explica el porqué.** Cada vez que el sistema hace algo que puede parecer raro (preguntar antes de enseñar, repetir un error), Lupi lo explica en una frase.
5. **El mapa es recompensa, no menú.** Se mira y se celebra; no es el lugar donde se configura nada.

## Tokens de diseño

Se definen una sola vez en `shared/styles/app.css` (`@theme` de Tailwind). Prohibido usar otros colores.

| Token            | Valor     | Uso                                                   |
| ---------------- | --------- | ----------------------------------------------------- |
| `bg`             | `#081326` | Fondo de la app (azul marino profundo)                |
| `bg-deep`        | `#060E1C` | Fondo del mapa, fondos hundidos                       |
| `surface`        | `#0F203B` | Tarjetas, hojas inferiores                            |
| `surface-2`      | `#152B4C` | Elementos dentro de tarjetas (stats, chips)           |
| `line`           | `#21395E` | Bordes                                                |
| `grid`           | `#1A3153` | Líneas de la grilla del mapa, separadores             |
| `text`           | `#F3EBDD` | Texto principal                                       |
| `text-soft`      | `#C9D1DE` | Texto secundario largo                                |
| `muted`          | `#A9B4C6` | Etiquetas, texto auxiliar                             |
| `primary`        | `#FF8A3D` | Botón principal, zonas conquistadas, acentos          |
| `primary-ink`    | `#1F0E02` | Texto sobre `primary`                                 |
| `primary-soft`   | `#FFB27A` | Hover, "se está borrando" en texto                    |
| `progress`       | `#4FD1C5` | Zonas en curso, calibración                           |
| `progress-fill`  | `#1F4D5C` | Relleno de zonas en curso                             |
| `mirage`         | `#FF6B8B` | Espejismos (error con alta confianza)                 |
| `erode`          | `#8A5A3A` + rayado `#5A3720` | Zonas que se están borrando     |
| `fog-tile`       | `#0D1C34` | Hexágonos bajo la niebla                              |

- **Tipografía:** títulos en **Bricolage Grotesque** (700–800), texto en **Inter** (400–700). Los archivos van dentro de la app (`@fontsource-variable`, solo latín) con `font-display: swap`, para que se vean sin red.
- **Radios:** botones y campos 16px, tarjetas 20–24px, chips 99px.
- **Botón principal:** 56px de alto, ancho completo en móvil, `primary` con texto `primary-ink`, 17px, Bricolage 700.
- **Área táctil mínima:** 44×44px.
- **Íconos:** SVG de trazo (2px, extremos redondeados), nunca emoji.

## Lupi, la mascota

- Erizo explorador con gafas redondas y pañuelo naranja. Archivos de referencia: `ux/lupi-happy.svg` y `ux/lupi-sad.svg`.
- Implementarlo como **un componente** `shared/ui/Lupi.svelte` con props `size` y `mood: 'happy' | 'sad'`. Los ids de los gradientes deben ser únicos por instancia (usar `$props.id()` o un contador).
- Tono de Lupi: cercano, rioplatense, breve (máximo 2 líneas). Nunca culpa al usuario. Ejemplos:
  - "Dos zonas se están borrando y hay una nueva detrás de la niebla. ¿Vamos?"
  - "Todavía no viste este tema. Intentalo igual: equivocarte ahora te ayuda a recordarlo después."
  - "Tranqui: los errores que cometés muy seguro son los que mejor se aprenden. Te lo vuelvo a preguntar en unos días."

## El mapa hexagonal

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
- **Lupi** marca en el mapa la zona en curso actual, con un halo `progress` que pulsa.
- La bandera marca la primera zona conquistada.
- **Leyenda** siempre visible debajo del mapa con los 4 estados.
- Tocar una zona abre una tarjeta clara (fondo `text`, texto `bg`) con: nombre, estado y "Necesitás: …" con los prerrequisitos y su ✓.
- Accesibilidad: el SVG tiene `role="img"` y un `aria-label` que resume el estado ("12 zonas conquistadas, 2 en curso…"). Existe una vista en lista accesible desde el mapa.
- Con más de ~40 zonas, el mapa permite hacer zoom y arrastrar (pinch/rueda), y abre centrado en la zona en curso. Pendiente: el primer territorio tiene 32.

## Pantallas

### 1. Bienvenida (solo la primera vez)
Mapa decorativo con niebla arriba, Lupi grande, "Aprendé explorando", 3 pasos (Respondé · Entendé · Conquistá), selector de territorio (los no disponibles como "Próximamente") y "Empezar a explorar". Texto al pie: "Sin cuentas ni configuraciones. Tu progreso se guarda en este dispositivo."

### 2. Mapa (inicio)
Arriba: "Tu territorio", nombre, barra de progreso "N de M zonas" y chip de racha. Centro: el mapa. Abajo: hoja con Lupi + mensaje del día, 3 datos (para recuperar · zonas nuevas · minutos aprox.) y **"Explorar hoy"**. Navegación: por ahora solo existe el Mapa, así que en móvil no hay barra; Progreso y Perfil se agregan cuando tengan contenido definido. La pausa de la racha se abre tocando el chip de racha.

### 3. Pregunta
- Arriba: botón salir (X), "Pregunta N de T" y **un indicador de 4 etapas con nombre**: Recuperar · Explorar · Aprender · Desafío. Las etapas que la sesión no tiene ese día se ocultan; nunca se muestran más de 4.
- Chip de contexto: "Zona nueva · {concepto}" (verde agua) o "Recuperando · {concepto}" (naranja).
- Tarjeta con el enunciado y, si existe, la imagen del ejercicio. Fórmulas con KaTeX.
- En el sondeo, el aviso de Lupi sobre intentar sin saber.
- Respuesta según el tipo de ejercicio.
- "¿Qué tan seguro estás?" con 3 botones: **Estoy adivinando · Creo que sí · Estoy seguro**. Obligatorio antes de comprobar.
- Abajo: "Necesito una pista" (secundario) y **"Comprobar"**.

### 4. Respuesta
- **Acierto:** tarjeta `progress`, "¡Bien!" + por qué es correcto en una línea. Pendiente: el formato del territorio todavía no tiene ese texto por ejercicio, así que hoy se muestra solo "¡Bien!".
- **Error:** tarjeta neutra con tu respuesta tachada, la correcta y la explicación del error típico detectado.
- **Espejismo** (error con "Estoy seguro"): tarjeta `mirage`, "Estabas seguro, pero no era así", explicación del error típico con apoyo visual si existe, y Lupi triste con su frase.
- Botones: "Preguntar a tu IA" (secundario, copia el prompt) y **"Entendido"**.

### 5. Fin de la expedición
Mapa chico con las zonas ganadas brillando, Lupi, "¡Expedición completada!", 4 datos (zonas conquistadas, recuperadas, respuestas correctas, racha), tarjeta de calibración en palabras ("Sabés lo que sabés" + barra; o "Necesitamos más respuestas para medirlo" si no hay datos suficientes), próxima expedición y **"Ver mi mapa"**.

## Comportamiento (reglas que la UI debe cumplir)

1. **Sin meta configurada:** "Explorar hoy" usa el territorio elegido en la bienvenida; dentro de él, el planificador elige solo. Fijar una zona como destino es opcional, desde la tarjeta de la zona ("Ir hacia acá").
2. **Ninguna pregunta se repite en una sesión**, ni con otra variante. Si un objetivo no tiene más ejercicios disponibles, ese paso se saltea.
3. **El conteo "Pregunta N de T"** corresponde a los pasos reales planificados; si un paso se saltea, T se ajusta.
4. Salir a mitad de una sesión pide confirmación y lo respondido queda guardado.

## Responsive

- Móvil primero (390px). Hasta 768px: una columna, navegación abajo.
- Desde 1024px: navegación arriba; el mapa ocupa el área principal y el panel de Lupi, el botón y "En la expedición de hoy" van en una columna lateral de ~360px. Las pantallas de pregunta y respuesta se centran con ancho máximo de 560px.

## Movimiento

- Transiciones cortas (150–250ms) entre pasos de la sesión.
- Al conquistar una zona: el hexágono pasa a naranja con un brillo que pulsa 2 veces.
- Todo respeta `prefers-reduced-motion`.
