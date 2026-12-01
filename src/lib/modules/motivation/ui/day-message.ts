import type { Companion } from '#lib/shared/companion/catalog';

// La frase del día del compañero en el inicio (ux.md → «Tu compañero»): cercana, breve y sin culpas.

export interface DayOutlook {
	/** Zonas que se están borrando. */
	eroding: number;
	/** Repasos que la sesión de hoy recupera. */
	toRecover: number;
	/** Zonas nuevas que la sesión de hoy explora. */
	newZones: number;
}

const zones = (n: number) =>
	n === 1 ? 'Una zona se está borrando' : `${n} zonas se están borrando`;

export function dayMessage(
	{ eroding, toRecover, newZones }: DayOutlook,
	{ lines }: Companion
): string {
	const fresh = newZones > 0 ? ' y hay una nueva detrás de la niebla' : '';
	if (eroding > 0) return `${zones(eroding)}${fresh}. ${lines.go}`;
	if (toRecover > 0 && newZones > 0) return lines.recoverAndExplore;
	if (toRecover > 0) return lines.recover;
	if (newZones > 0) return lines.explore;
	return lines.allDone;
}
