import { type ForecastDay, forecast } from '../domain/forecast';
import type { ReviewCardStore } from './ports/review-card-store.port';

export function makeGetForecast({ cards }: { cards: ReviewCardStore }) {
	return async function getForecast(now: Date, days: number): Promise<ForecastDay[]> {
		return forecast(await cards.getAll(), now, days);
	};
}
