import { createFirebaseBackend } from './firebase/backend';
import type { QuizBackend } from './types';

export const backend: QuizBackend = createFirebaseBackend();
export * from './types';
export * from './clock';
export * from './settings';
export * from './titles';
