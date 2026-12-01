import { makeMemoryJournalStore } from '../../infrastructure/memory-journal-store';
import { makeMemoryMasteryStore } from '../../infrastructure/memory-mastery-store';
import { makeMemoryPreferenceStore } from '../../infrastructure/memory-preference-store';
import { describeJournalStoreContract } from './journal-store.contract';
import { describeMasteryStoreContract } from './mastery-store.contract';
import { describePreferenceStoreContract } from './preference-store.contract';

describeJournalStoreContract('MemoryJournalStore', makeMemoryJournalStore);
describeMasteryStoreContract('MemoryMasteryStore', makeMemoryMasteryStore);
describePreferenceStoreContract('MemoryPreferenceStore', makeMemoryPreferenceStore);
