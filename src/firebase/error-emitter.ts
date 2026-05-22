
import { EventEmitter } from 'events';

/**
 * Global error emitter for centralizing Firebase and application errors.
 */
export const errorEmitter = new EventEmitter();
