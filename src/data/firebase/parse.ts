import type { AnswerValue, LiveQuestion, Room } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseLive(data: unknown): LiveQuestion | null {
  if (!isRecord(data)) return null;
  const { questionId, type, text, options, open, showResult } = data;
  if (typeof questionId !== 'string' || questionId === '') return null;
  if (type !== 'choice' && type !== 'scale' && type !== 'short') return null;
  if (typeof text !== 'string') return null;
  if (!Array.isArray(options) || !options.every((option) => typeof option === 'string')) return null;
  return { questionId, type, text, options, open: open === true, showResult: showResult === true };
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
