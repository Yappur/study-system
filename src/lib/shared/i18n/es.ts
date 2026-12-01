// Textos de interfaz (project-structure.md → «Un texto de interfaz»). Los componentes no
// escriben textos sueltos: así se revisan juntos y se traducen en un solo lugar.

export const es = {
	app: {
		name: 'ATLAS ONE',
		tagline: 'Aprendé por recuperación, repaso espaciado y práctica verificable.',
		loading: 'Cargando…',
		contentUnavailable:
			'No se pudo leer el contenido. Si es la primera vez que abrís la app, conectate una vez a internet.',
		noTerritory: 'Todavía no hay territorios publicados.',
		back: 'Volver al inicio',
		storageUnavailable:
			'No se pudo abrir el almacenamiento del dispositivo. Revisá que el navegador permita guardar datos (el modo privado puede impedirlo) y recargá.'
	},
	home: {
		study: 'Estudiar',
		dueToday: (n: number) =>
			n === 0
				? 'No tenés repasos vencidos.'
				: n === 1
					? '1 repaso vencido.'
					: `${n} repasos vencidos.`,
		territories: 'Territorios',
		openMap: 'Ver mapa',
		noMap: 'No se encontró ese territorio.'
	},
	session: {
		chooseDuration: '¿Cuánto tiempo tenés hoy?',
		minutes: (n: number) => `${n} min`,
		start: 'Empezar',
		planning: 'Armando tu sesión…',
		targetIntro: (statement: string) => `Hoy aprendés: ${statement}`,
		reinforcement: (statement: string) =>
			`Venís fallando un objetivo seguido. Antes, reforzamos su base: ${statement}`,
		emptyPlan: 'No hay nada para estudiar ahora. Volvé más tarde para tus repasos.',
		progress: (current: number, total: number) => `Paso ${current} de ${total}`,
		phase: {
			claim: 'Repaso',
			probe: 'Sondeo: intentá antes de estudiar',
			learn: 'Aprender',
			challenge: 'Desafío mixto'
		},
		probeNote: 'Fallar acá no resta nada: intentar antes ayuda a aprender después.',
		next: 'Seguir',
		finish: 'Ver resumen',
		saving: 'Guardando…',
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
		moveUp: (text: string) => `Subir «${text}»`,
		moveDown: (text: string) => `Bajar «${text}»`,
		hint: 'Pedir una pista',
		noMoreHints: 'No hay más pistas.',
		hintsUsed: (n: number) => (n === 1 ? '1 pista usada' : `${n} pistas usadas`)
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
		approved: 'Tu explicación cubre todo lo esencial.',
		incomplete: (missing: number) =>
			missing === 1
				? 'Te faltó 1 punto. Releé la lista: la próxima vez incluilo.'
				: `Te faltaron ${missing} puntos. Releé la lista: la próxima vez incluilos.`
	},
	feedback: {
		correct: '¡Correcto!',
		incorrect: 'No es correcto.',
		correctAnswer: (text: string) => `La respuesta correcta es: ${text}`,
		mirageTitle: 'Espejismo',
		mirage:
			'Estabas seguro y no era así. Estos errores son los que más conviene corregir: vuelve en tu próximo repaso.'
	},
	summary: {
		title: 'Sesión terminada',
		answered: (correct: number, total: number) => `${correct} de ${total} respuestas correctas`,
		mirages: (n: number) => (n === 1 ? '1 espejismo detectado' : `${n} espejismos detectados`),
		changes: 'Qué cambió en tu mapa',
		noChanges: 'Ningún objetivo cambió de nivel esta vez. El repaso igual cuenta.',
		calibration: 'Tu apuesta de confianza',
		calibrationRow: (label: string, correct: number, total: number) =>
			`${label}: ${correct} de ${total} correctas`,
		calibrationScore: (pct: number) => `Calibración acumulada: ${pct} %`,
		calibrationMissing: (n: number) => `La calibración aparece con 20 respuestas: faltan ${n}.`,
		nextReview: (days: number | null) =>
			days === null
				? 'No hay repasos agendados.'
				: days === 0
					? 'Tu próximo repaso es hoy.'
					: days === 1
						? 'Tu próximo repaso es mañana.'
						: `Tu próximo repaso es en ${days} días.`,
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
		title: (territory: string) => `Mapa: ${territory}`,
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
		days: (n: number) => (n === 1 ? '1 día de racha' : `${n} días de racha`),
		none: 'Sin racha todavía: una sesión corta la empieza.',
		todayDone: 'Hoy ya estudiaste.',
		todayPending: 'Hoy todavía no estudiaste.',
		paused: (until: string) => `Racha en pausa hasta el ${until}.`,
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
