import type {
  AnswerValue,
  Library,
  LiveQuestion,
  QuestionBody,
  QuestionDraft,
  Room,
  SavedQuestion,
} from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseBody(data: Record<string, unknown>): QuestionBody | null {
  const { type, text, options } = data;
  if (type !== 'choice' && type !== 'scale' && type !== 'short') return null;
  if (typeof text !== 'string') return null;
  if (!Array.isArray(options) || !options.every((option) => typeof option === 'string')) return null;
  return { type, text, options };
}

/** 6단계 전에 만든 문제에는 정답과 예상 답이 없다. */
function parseCorrect(value: unknown, { type, options }: QuestionBody): number | null {
  return type === 'choice' && typeof value === 'number' && options[value] !== undefined ? value : null;
}

function parseDraft(data: Record<string, unknown>): QuestionDraft | null {
  const body = parseBody(data);
  if (!body) return null;
  const samples = Array.isArray(data.samples) ? data.samples : [];
  return {
    ...body,
    answer: parseCorrect(data.answer, body),
    samples: samples.filter((sample) => typeof sample === 'string'),
  };
}

function parseLive(data: unknown): LiveQuestion | null {
  if (!isRecord(data)) return null;
  const { questionId, open, showResult } = data;
  if (typeof questionId !== 'string' || questionId === '') return null;
  const body = parseBody(data);
  if (!body) return null;
  return {
    questionId,
    ...body,
    open: open === true,
    showResult: showResult === true,
    review: data.review === true,
    answer: parseCorrect(data.answer, body),
  };
}

export function parseQuestion(id: string, data: unknown): SavedQuestion | null {
  if (!isRecord(data)) return null;
  const draft = parseDraft(data);
  if (!draft) return null;
  const order = typeof data.order === 'number' ? data.order : 0;
  return { id, order, ...draft, asked: typeof data.askedAt === 'number' };
}

/** 보관함 문서를 종류별로 나누고 최근 것부터 놓는다. */
export function parseLibrary(docs: { id: string; data: unknown }[]): Library {
  const library: Library = { questions: [], groups: [], rooms: [] };
  const sorted = docs
    .map(({ id, data }) => ({ id, data: isRecord(data) ? data : {} }))
    .map((entry) => ({ ...entry, order: typeof entry.data.order === 'number' ? entry.data.order : 0 }))
    .sort((a, b) => b.order - a.order);
  for (const { id, data, order } of sorted) {
    const title = typeof data.title === 'string' ? data.title : '';
    if (data.kind === 'question') {
      const draft = parseDraft(data);
      if (draft) library.questions.push({ id, ...draft });
    } else if (data.kind === 'group') {
      const ids = Array.isArray(data.questionIds) ? data.questionIds : [];
      library.groups.push({ id, title, questionIds: ids.filter((item) => typeof item === 'string') });
    } else if (data.kind === 'room' && typeof data.code === 'string') {
      library.rooms.push({ code: data.code, title, openedAt: order });
    }
  }
  const known = new Set(library.questions.map((question) => question.id));
  for (const group of library.groups) {
    group.questionIds = group.questionIds.filter((id) => known.has(id));
  }
  return library;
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

/**
 * 답 자리에 적는 "문제를 보고 있음" 표시. 보기 번호(0~5)와 점수(1~5)에 없는 수를 쓴다.
 * 학생은 답 말고는 쓸 수 없는 보안 규칙 안에서 전체 인원을 세는 방법이다.
 */
export const PRESENT = 10;

export function parseAnswer(data: unknown): AnswerValue | null {
  const value = isRecord(data) ? data.value : null;
  if (value === PRESENT) return null;
  return typeof value === 'number' || typeof value === 'string' ? value : null;
}

export function parseHidden(data: unknown): string[] {
  const hidden = isRecord(data) ? data.hidden : null;
  return Array.isArray(hidden) ? hidden.filter((word) => typeof word === 'string') : [];
}
