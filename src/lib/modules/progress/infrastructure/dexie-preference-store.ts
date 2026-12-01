import type { PreferenceStore } from '../application/ports/preference-store.port';
import type { ProgressDatabase } from './dexie-progress-database';

/** Usa la tabla `meta`, que ya existe en la versión 1 de la base: no hace falta migrar. */
export function makeDexiePreferenceStore(db: ProgressDatabase): PreferenceStore {
	const prefix = 'pref:';
	return {
		async get(key) {
			const row = await db.meta.get(prefix + key);
			return typeof row?.value === 'string' ? row.value : undefined;
		},
		async set(key, value) {
			await db.meta.put({ key: prefix + key, value });
		}
	};
}
