import type { PreferenceStore } from '../application/ports/preference-store.port';

export function makeMemoryPreferenceStore(): PreferenceStore {
	const values = new Map<string, string>();
	return {
		async get(key) {
			return values.get(key);
		},
		async set(key, value) {
			values.set(key, value);
		}
	};
}
