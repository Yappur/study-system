import { makeMemoryContentSource } from '../../infrastructure/memory-content-source';
import { describeContentSourceContract } from './content-source.contract';

describeContentSourceContract('MemoryContentSource', makeMemoryContentSource);
