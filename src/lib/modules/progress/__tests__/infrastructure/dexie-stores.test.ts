import { IDBKeyRange, indexedDB } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { makeDexieJournalStore } from '../../infrastructure/dexie-journal-store';
import { makeDexieMasteryStore } from '../../infrastructure/dexie-mastery-store';
import { makeDexiePreferenceStore } from '../../infrastructure/dexie-preference-store';
import { openProgressDatabase } from '../../infrastructure/dexie-progress-database';
import { answered } from '../fixtures';
import { describeJournalStoreContract } from './journal-store.contract';
import { describeMasteryStoreContract } from './mastery-store.contract';
import { describePreferenceStoreContract } from './preference-store.contract';

// IndexedDB en memoria (fake-indexeddb): cada test abre una base nueva para no compartir datos.
let databases = 0;
const freshDatabase = () =>
	openProgressDatabase(`atlas-progress-test-${++databases}`, { indexedDB, IDBKeyRange });

describeJournalStoreContract('DexieJournalStore', () => makeDexieJournalStore(freshDatabase()));
describeMasteryStoreContract('DexieMasteryStore', () => makeDexieMasteryStore(freshDatabase()));
describePreferenceStoreContract('DexiePreferenceStore', () =>
	makeDexiePreferenceStore(freshDatabase())
);

describe('DexieJournalStore', () => {
	it('guarda cada evento como pendiente de sincronizar', async () => {
		const db = freshDatabase();
		const event = answered();
		await makeDexieJournalStore(db).append(event);
		expect((await db.journal.get(event.id))?.synced).toBe(0);
	});

	it('el diario sobrevive a cerrar y reabrir la base', async () => {
		const name = `atlas-progress-reopen-${++databases}`;
		const event = answered();
		const first = openProgressDatabase(name, { indexedDB, IDBKeyRange });
		await makeDexieJournalStore(first).append(event);
		first.close();

		const reopened = openProgressDatabase(name, { indexedDB, IDBKeyRange });
		expect(await makeDexieJournalStore(reopened).readSince()).toEqual([event]);
	});
});
