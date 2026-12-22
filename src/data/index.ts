import { createDemoBackend } from './demo/backend';
import type { QuizBackend } from './types';

export const backend: QuizBackend = createDemoBackend();
export * from './types';
