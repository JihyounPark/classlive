import type { AnswerValue, LiveQuestion, QuestionDraft, Room, SavedQuestion } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseDraft(data: Record<string, unknown>): QuestionDraft | null {
  const { type, text, options } = data;
  if (type !== 'choice' && type !== 'scale' && type !== 'short') return null;
  if (typeof text !== 'string') return null;
  if (!Array.isArray(options) || !options.every((option) => typeof option === 'string')) return null;
  return { type, text, options };
}

function parseLive(data: unknown): LiveQuestion | null {
  if (!isRecord(data)) return null;
  const { questionId, open, showResult } = data;
  if (typeof questionId !== 'string' || questionId === '') return null;
  const draft = parseDraft(data);
  if (!draft) return null;
  return { questionId, ...draft, open: open === true, showResult: showResult === true };
}

export function parseQuestion(id: string, data: unknown): SavedQuestion | null {
  if (!isRecord(data)) return null;
  const draft = parseDraft(data);
  if (!draft) return null;
  const order = typeof data.order === 'number' ? data.order : 0;
  return { id, order, ...draft, asked: typeof data.askedAt === 'number' };
}

/** DB에서 읽은 값은 믿지 않고 형식을 확인한다. 문제가 깨져 있으면 대기 상태로 본다. */
export function parseRoom(code: string, data: unknown): Room {
  const room = isRecord(data) ? data : {};
  return {
    code,
    title: typeof room.title === 'string' ? room.title : '',
    live: parseLive(room.live),
  };
}

export function parseAnswer(data: unknown): AnswerValue | null {
  const value = isRecord(data) ? data.value : null;
  return typeof value === 'number' || typeof value === 'string' ? value : null;
}

export function parseHidden(data: unknown): string[] {
  const hidden = isRecord(data) ? data.hidden : null;
  return Array.isArray(hidden) ? hidden.filter((word) => typeof word === 'string') : [];
}
