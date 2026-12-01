// Textos que se repiten o conviene revisar juntos. Es un objeto plano, sin funciones ni sistema
// de traducción: un texto corto de un solo uso puede ir directo en su componente.

export const es = {
	app: {
		name: 'ATLAS ONE',
		tagline: 'Aprendé por recuperación, repaso espaciado y práctica verificable.',
		loading: 'Cargando…',
		contentUnavailable:
			'No se pudo leer el contenido. Si es la primera vez que abrís la app, conectate una vez a internet.',
		noTerritory: 'Todavía no hay territorios publicados.',
		storageUnavailable:
			'No se pudo abrir el almacenamiento del dispositivo. Revisá que el navegador permita guardar datos (el modo privado puede impedirlo) y recargá.'
	},
	home: {
		study: 'Estudiar',
		territories: 'Territorios',
		openMap: 'Ver mapa',
		noMap: 'No se encontró ese territorio.'
	},
	session: {
		chooseDuration: '¿Cuánto tiempo tenés hoy?',
		start: 'Empezar',
		planning: 'Armando tu sesión…',
		emptyPlan: 'No hay nada para estudiar ahora. Volvé más tarde para tus repasos.',
		phase: {
			claim: 'Repaso',
			probe: 'Sondeo: intentá antes de estudiar',
			learn: 'Aprender',
			challenge: 'Desafío mixto'
		},
		probeNote: 'Fallar acá no resta nada: intentar antes ayuda a aprender después.',
		next: 'Seguir',
		finish: 'Ver resumen',
		quit: 'Terminar ahora'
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
		answer: 'Responder',
		answerLabel: 'Tu respuesta',
		numericPlaceholder: 'Escribí un número (coma o punto decimal)',
		hint: 'Pedir una pista',
		noMoreHints: 'No hay más pistas.'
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
		correct: '¡Correcto!',
		incorrect: 'No es correcto.',
		mirageTitle: 'Espejismo',
		mirage:
			'Estabas seguro y no era así. Estos errores son los que más conviene corregir: vuelve en tu próximo repaso.'
	},
	summary: {
		title: 'Sesión terminada',
		changes: 'Qué cambió en tu mapa',
		noChanges: 'Ningún objetivo cambió de nivel esta vez. El repaso igual cuenta.',
		calibration: 'Tu apuesta de confianza',
		again: 'Otra sesión',
		map: 'Ver el mapa'
	},
	mastery: {
		unseen: 'Sin ver',
		introduced: 'Presentado',
		practicing: 'Practicando',
		solid: 'Sólido',
		mastered: 'Dominado'
	},
	map: {
		title: 'Mapa',
		viewMap: 'Mapa',
		viewList: 'Lista',
		state: {
			fog: 'Niebla',
			open: 'Disponible',
			progress: 'En progreso',
			conquered: 'Conquistado',
			eroding: 'Erosionándose'
		},
		legend: {
			fog: 'En la niebla: todavía bloqueado',
			open: 'Disponible',
			progress: 'En progreso',
			conquered: 'Conquistado',
			eroding: 'Erosionándose: necesita repaso'
		},
		requires: 'Requiere',
		unlocks: 'Desbloquea',
		nothing: 'Nada',
		setGoal: 'Fijar como meta',
		goalSet: 'Es tu meta actual',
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
		button: 'Seguir con tu IA',
		explain:
			'Copiamos un pedido para tu chat de IA: te va a guiar sin darte la respuesta. Nada vuelve a la app.',
		copied: 'Copiado. Pegalo en el chat que prefieras:',
		copyFailed: 'No se pudo copiar. Seleccioná el texto y copialo a mano:',
		close: 'Cerrar'
	}
} as const;
