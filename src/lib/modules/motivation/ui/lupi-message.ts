// La frase del día de Lupi en el inicio (ux.md → «Lupi, la mascota»): cercana, breve y sin culpas.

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

export function lupiMessage({ eroding, toRecover, newZones }: DayOutlook): string {
	const fresh = newZones > 0 ? ' y hay una nueva detrás de la niebla' : '';
	if (eroding > 0) return `${zones(eroding)}${fresh}. ¿Vamos?`;
	if (toRecover > 0 && newZones > 0) {
		return 'Primero recuperamos lo que ya sabés y después despejamos niebla. ¿Vamos?';
	}
	if (toRecover > 0) return 'Hoy toca recuperar lo que ya conquistaste. Es rápido, ¿vamos?';
	if (newZones > 0) return 'Hay una zona nueva esperando detrás de la niebla. ¿Vamos?';
	return 'Por hoy está todo al día. Si querés, practicamos un desafío.';
}
