import { createContext } from 'svelte';
import type { Companion, CompanionId } from './catalog';

// El compañero elegido lo fija +layout.svelte (que lo lee de la preferencia local) y lo leen
// practice, study y motivation sin conocerse entre sí ni conocer progress.
export interface CompanionState {
	readonly current: Companion;
	choose(id: CompanionId): Promise<void>;
}

export const [getCompanion, setCompanion] = createContext<CompanionState>();
