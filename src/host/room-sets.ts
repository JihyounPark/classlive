import type { AnswerValue, QuestionResult, RoomEntry, SavedQuestion } from '../data';
import { originalOf } from '../data/english';
import { wordKey } from './words';
import { getLang, t } from '../i18n';

export const sameTitle = () => t('같은 이름의 기본틀이 이미 있습니다. 다른 이름을 써 주세요.');

/** 기본틀. 한 번 고른 문제와, 그 문제로 연 모든 방 */
export interface RoomSet {
  id: string;
  title: string;
  /** 문제 수. 아직 모르면 null */
  size: number | null;
  /** 최근에 연 것부터 */
  rooms: RoomEntry[];
}

/** 방 목록을 같은 문제로 연 것끼리 묶는다. 최근에 연 묶음부터 */
export function groupRooms(rooms: RoomEntry[]): RoomSet[] {
  const sets = new Map<string, RoomEntry[]>();
  for (const room of rooms) sets.set(room.setId, [...(sets.get(room.setId) ?? []), room]);
  return [...sets].map(([id, list]) => {
    // 처음 만든 방이 본이다. 지웠으면 그다음에 연 것이 대신한다.
    const original = list.at(-1)!;
    return { id, title: original.title || t('이름 없는 기본틀'), size: original.size, rooms: list };
  });
}

export const findSet = (sets: RoomSet[], code: string | null) =>
  sets.find(({ id, rooms }) => id === code || rooms.some((room) => room.code === code));

const formats = {
  month: 'long',
  day: 'numeric',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
} as const;
const when = {
  ko: new Intl.DateTimeFormat('ko-KR', formats),
  en: new Intl.DateTimeFormat('en-US', formats),
};
export const openedText = (room: RoomEntry) => when[getLang()].format(room.openedAt);
/** 분반 이름을 쓰지 않았으면 연 날짜와 시각으로 부른다. */
export const roomName = (room: RoomEntry) => room.name || openedText(room);

export interface RoomResults {
  room: RoomEntry;
  results: QuestionResult[];
}

/** 참여한 학생 수. 열려 있는 방은 아직 세지 않았으므로 문제를 본 학생 수로 어림한다. */
export const participants = ({ room, results }: RoomResults) =>
  Math.max(room.joined ?? 0, ...results.map(({ present }) => present));

export interface MergedQuestion {
  key: string;
  question: SavedQuestion;
  /** 모든 방의 답. 방마다 숨긴 답은 뺐다. */
  values: AnswerValue[];
  /** 숨긴 답까지 센 응답 수 */
  count: number;
  /** 이 문제를 낸 방의 답 */
  rooms: Map<string, { values: AnswerValue[]; count: number }>;
}

/** 다른 방에서 유형이나 보기를 고쳤으면 답의 뜻이 달라져 합칠 수 없다. */
const mergeKey = (question: SavedQuestion) =>
  JSON.stringify([question.id, question.type, question.type === 'choice' ? originalOf(question).options : null]);

/** 여러 방의 결과를 문제별로 모은다. 방에서의 순서를 따른다. */
export function mergeResults(all: RoomResults[]): MergedQuestion[] {
  const merged = new Map<string, MergedQuestion & { position: number }>();
  for (const { room, results } of all) {
    for (const { question, position, values, hidden } of results) {
      const key = mergeKey(question);
      const visible = values.filter((value) => typeof value !== 'string' || !hidden.includes(wordKey(value)));
      const entry = merged.get(key) ?? { key, question, values: [], count: 0, rooms: new Map(), position };
      entry.values = [...entry.values, ...visible];
      entry.count += values.length;
      entry.rooms.set(room.code, { values: visible, count: values.length });
      entry.position = Math.min(entry.position, position);
      merged.set(key, entry);
    }
  }
  return [...merged.values()].sort((a, b) => a.position - b.position);
}
