// Textos que se repiten o conviene revisar juntos. Es un objeto plano, sin funciones ni sistema
// de traducción: un texto corto de un solo uso puede ir directo en su componente.

export const es = {
	app: {
		name: 'ATLAS ONE',
		tagline: 'Aprendé por recuperación, repaso espaciado y práctica verificable.',
		loading: 'Cargando…',
		contentUnavailable:
			'No se pudo leer el contenido. Si es la primera vez que abrís la app, conectate una vez a internet.',
		noTerritory: 'Todavía no hay islas publicadas.',
		storageUnavailable:
			'No se pudo abrir el almacenamiento del dispositivo. Revisá que el navegador permita guardar datos (el modo privado puede impedirlo) y recargá.'
	},
	home: {
		explore: 'Explorar hoy',
		toRecover: 'para recuperar',
		newZones: 'zonas nuevas',
		minutes: 'aprox.',
		todayTitle: 'En la expedición de hoy'
	},
	diagnostic: {
		title: 'Diagnóstico',
		offer: '¿Ya sabés algo de esto?',
		knowSome: 'Ya sé algo',
		fromScratch: 'Empiezo de cero',
		loading: 'Preparando las preguntas…',
		question: 'Pregunta',
		done: '¡Diagnóstico listo!',
		cleared: 'zonas despejadas',
		quitConfirm: '¿Salir del diagnóstico? Lo que respondiste queda guardado.',
		quitNo: 'Seguir respondiendo'
	},
	session: {
		planning: 'Armando tu expedición…',
		emptyPlan: 'No hay nada para explorar ahora. Volvé más tarde para tus repasos.',
		stage: {
			claim: 'Recuperar',
			probe: 'Explorar',
			learn: 'Aprender',
			challenge: 'Desafío'
		},
		newZone: 'Zona nueva',
		recovering: 'Recuperando',
		next: 'Seguir',
		understood: 'Entendido',
		quit: 'Salir',
		quitConfirm: '¿Salir de la expedición? Lo que respondiste queda guardado.',
		quitYes: 'Salir',
		quitNo: 'Seguir explorando'
	},
	explanation: {
		levels: {
			intuition: 'Intuición',
			analogy: 'Analogía',
			example: 'Ejemplo',
			formal: 'Formal',
			limits: 'Límites'
		},
		another: 'Otra forma de verlo',
		whyItMatters: 'Para qué sirve'
	},
	exercise: {
		answer: 'Comprobar',
		answerLabel: 'Tu respuesta',
		numericPlaceholder: 'Escribí un número',
		hint: 'Necesito una pista',
		noMoreHints: 'No hay más pistas.'
	},
	islandFilter: {
		search: 'Buscar una isla',
		category: 'Categoría',
		all: 'Todas',
		categories: { matematica: 'Matemática', programacion: 'Programación', medicina: 'Medicina' },
		empty: 'Ninguna isla coincide con la búsqueda.'
	},
	flashcard: {
		flip: 'Dar vuelta',
		back: 'Respuesta de la tarjeta',
		knew: 'La sabía',
		didNotKnow: 'No la sabía'
	},
	confidence: {
		question: '¿Qué tan seguro estás?',
		// Deben reflejar los aciertos esperados de pedagogy.md: 40 %, 70 % y 95 %.
		labels: { 1: 'Estoy adivinando', 2: 'Creo que sí', 3: 'Estoy seguro' }
	},
	selfExplanation: {
		write: 'Explicalo con tus palabras. No se guarda: es para vos.',
		check: 'Ahora compará con la lista. Marcá solo lo que tu explicación de verdad dice.',
		submit: 'Listo',
		approved: 'Tu explicación cubre todo lo esencial.'
	},
	feedback: {
		correct: '¡Bien!',
		incorrect: 'No era esa.',
		mirageTitle: 'Espejismo',
		mirage: 'Estabas seguro, pero no era así'
	},
	summary: {
		title: '¡Expedición completada!',
		conquered: 'zonas conquistadas',
		recovered: 'recuperadas',
		correct: 'respuestas correctas',
		streak: 'de racha',
		calibrationGood: 'Sabés lo que sabés',
		calibrationOver: 'Te tenés más confianza de la que conviene',
		calibrationUnder: 'Sabés más de lo que creés',
		calibrationPending: 'Necesitamos más respuestas para medirlo',
		next: 'Próxima expedición',
		map: 'Ver mi mapa'
	},
	mastery: {
		unseen: 'Sin ver',
		introduced: 'Presentado',
		practicing: 'Practicando',
		solid: 'Sólido',
		mastered: 'Dominado'
	},
	map: {
		title: 'Tu isla',
		viewMap: 'Mapa',
		viewList: 'Lista',
		state: {
			fog: 'Bajo la niebla',
			open: 'Por explorar',
			progress: 'En curso',
			conquered: 'Conquistada',
			eroding: 'Se está borrando'
		},
		needs: 'Necesitás',
		nothing: 'Nada: podés empezar acá.',
		close: 'Cerrar'
	},
	streak: {
		none: 'Sin racha todavía: una sesión corta la empieza.',
		todayDone: 'Hoy ya estudiaste.',
		todayPending: 'Hoy todavía no estudiaste.',
		pause: 'Pausar la racha',
		pauseDays: 'Días de pausa',
		confirmPause: 'Pausar'
	},
	assist: {
		button: 'Preguntar a tu IA',
		explain:
			'Copiamos un pedido para tu chat de IA: te va a guiar sin darte la respuesta. Nada vuelve a la app.',
		copied: 'Copiado. Pegalo en el chat que prefieras:',
		copyFailed: 'No se pudo copiar. Seleccioná el texto y copialo a mano:',
		close: 'Cerrar'
	}
} as const;
