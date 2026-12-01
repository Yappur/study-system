/**
 * Preferencias locales del dispositivo (por ejemplo, el compañero elegido). No son progreso:
 * no van al diario ni se sincronizan, y perderlas no cambia nada del aprendizaje (ADR 0006).
 */
export interface PreferenceStore {
	get(key: string): Promise<string | undefined>;
	set(key: string, value: string): Promise<void>;
}
