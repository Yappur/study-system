import { IDBKeyRange, indexedDB } from 'fake-indexeddb';
import { makeDexieReviewCardStore } from '../../infrastructure/dexie-review-card-store';
import { openReviewDatabase } from '../../infrastructure/dexie-review-database';
import { makeMemoryReviewCardStore } from '../../infrastructure/memory-review-card-store';
import { describeReviewCardStoreContract } from './review-card-store.contract';

let databases = 0;

describeReviewCardStoreContract('MemoryReviewCardStore', makeMemoryReviewCardStore);
describeReviewCardStoreContract('DexieReviewCardStore', () =>
	makeDexieReviewCardStore(
		openReviewDatabase(`atlas-review-test-${++databases}`, { indexedDB, IDBKeyRange })
	)
);
