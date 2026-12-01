// Racha (pedagogy.md → «Motivación»): umbral bajo y con pausas, para que no se vuelva ansiedad.
// Trabaja con días de calendario locales (AAAA-MM-DD); pasar de un instante a un día local
// depende de la zona horaria y lo hace la raíz de composición.

/** Pasos completados que hacen falta en una sesión para que el día cuente. */
export const MIN_STEPS_FOR_STREAK = 1;

export interface StreakInput {
	/** Días con al menos una sesión que alcanzó el umbral. */
	studyDays: readonly string[];
	/** Pausas registradas, con `from` y `until` incluidos. */
	pauses: readonly { from: string; until: string }[];
	today: string;
}

export interface Streak {
	days: number;
	studiedToday: boolean;
	/** Si hoy cae dentro de una pausa, hasta cuándo dura. */
	pausedUntil: string | null;
}

/**
 * Cuenta hacia atrás los días seguidos con estudio. Un día en pausa no corta la racha ni suma.
 * Hoy sin estudiar todavía no la corta: el día no terminó.
 */
export function computeStreak({ studyDays, pauses, today }: StreakInput): Streak {
	const studied = new Set(studyDays);
	const paused = (day: string) => pauses.some((p) => p.from <= day && day <= p.until);

	let days = 0;
	let day = studied.has(today) ? today : previousDay(today);
	// Termina siempre: las pausas son finitas y antes del primer estudio hay un día vacío.
	for (;;) {
		if (studied.has(day)) days++;
		else if (!paused(day)) break;
		day = previousDay(day);
	}

	const current = pauses.filter((p) => p.from <= today && today <= p.until);
	const pausedUntil = current.reduce<string | null>(
		(latest, p) => (latest === null || p.until > latest ? p.until : latest),
		null
	);
	return { days, studiedToday: studied.has(today), pausedUntil };
}

/** Pausa que empieza hoy y dura `days` días, contando hoy. */
export function pauseRange(today: string, days: number): { from: string; until: string } {
	return { from: today, until: addDays(today, Math.max(1, Math.floor(days)) - 1) };
}

/** Suma días a una fecha AAAA-MM-DD sin depender de la zona horaria (cálculo en UTC). */
export function addDays(day: string, delta: number): string {
	const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

function previousDay(day: string): string {
	return addDays(day, -1);
}
