import type { ReviewCard } from './review-card';

export interface ForecastDay {
	/** 0 = las próximas 24 horas (incluye lo atrasado), 1 = las 24 siguientes, etc. */
	day: number;
	count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Carga de repasos de los próximos días. Cuenta ventanas de 24 horas desde `now` y no días de
 * calendario: pasar a fechas locales depende de la zona horaria, y eso es cosa de la UI.
 */
export function forecast(cards: readonly ReviewCard[], now: Date, days: number): ForecastDay[] {
	const counts = Array.from({ length: days }, (_, day) => ({ day, count: 0 }));
	for (const card of cards) {
		const day = Math.max(0, Math.floor((Date.parse(card.due) - now.getTime()) / DAY_MS));
		const slot = counts[day];
		if (slot) slot.count++;
	}
	return counts;
}
