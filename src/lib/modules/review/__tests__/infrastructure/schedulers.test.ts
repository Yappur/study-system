import { makeMemoryScheduler } from '../../infrastructure/memory-scheduler';
import { createTsFsrsScheduler } from '../../infrastructure/ts-fsrs-scheduler';
import { describeSchedulerContract } from './scheduler.contract';

describeSchedulerContract('MemoryScheduler', makeMemoryScheduler);
describeSchedulerContract('TsFsrsScheduler', createTsFsrsScheduler);
