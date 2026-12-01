import { makeMemoryJournalStore } from '../../infrastructure/memory-journal-store';
import { makeMemoryMasteryStore } from '../../infrastructure/memory-mastery-store';
import { describeJournalStoreContract } from './journal-store.contract';
import { describeMasteryStoreContract } from './mastery-store.contract';

describeJournalStoreContract('MemoryJournalStore', makeMemoryJournalStore);
describeMasteryStoreContract('MemoryMasteryStore', makeMemoryMasteryStore);
