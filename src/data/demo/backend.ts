import {
  AnswerClosedError,
  type AnswerValue,
  type LiveQuestion,
  type QuizBackend,
  type Unsubscribe,
} from '../types';
import { DEMO_CODE, DEMO_QUESTIONS, DEMO_TITLE } from './sample';
import * as store from './store';

const LIVE_KEY = 'live';
const ANSWERS = 'answer:';
const answerKey = (questionId: string, uid: string) => `${ANSWERS}${questionId}:${uid}`;

function parse(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function readLive(): LiveQuestion | null {
  const saved = parse(store.read(LIVE_KEY)) as Partial<LiveQuestion> | null;
  const question = DEMO_QUESTIONS.find((q) => q.id === saved?.questionId);
  if (!saved || !question) return null;
  return {
    questionId: question.id,
    type: question.type,
    text: question.text,
    options: question.options,
    open: saved.open === true,
    showResult: saved.showResult === true,
  };
}

function writeLive(live: LiveQuestion) {
  store.write(LIVE_KEY, JSON.stringify(live));
}

function readAnswer(key: string): AnswerValue | null {
  const value = parse(store.read(key));
  return typeof value === 'number' || typeof value === 'string' ? value : null;
}

/** 마감된 문제에는 저장하지 않는다. */
export function saveAnswer(questionId: string, uid: string, value: AnswerValue) {
  const live = readLive();
  if (!live?.open || live.questionId !== questionId) throw new AnswerClosedError();
  store.write(answerKey(questionId, uid), JSON.stringify(value));
}

export function hasAnswer(questionId: string, uid: string) {
  return store.read(answerKey(questionId, uid)) !== null;
}

function myUid(): string {
  const saved = store.read('uid');
  if (saved) return saved;
  const uid = `me-${Math.random().toString(36).slice(2, 10)}`;
  store.write('uid', uid);
  return uid;
}

/** 값이 실제로 달라졌을 때만 알린다. */
function watch<T>(readValue: () => T, onChange: (value: T) => void): Unsubscribe {
  let last: string | undefined;
  const check = () => {
    const value = readValue();
    const text = JSON.stringify(value);
    if (text === last) return;
    last = text;
    onChange(value);
  };
  check();
  return store.subscribe(check);
}

export function createDemoBackend(delayMs = 350): QuizBackend {
  return {
    watchRoom(code, onChange) {
      if (code !== DEMO_CODE) {
        onChange({ status: 'missing' });
        return () => {};
      }
      return watch(readLive, (live) =>
        onChange({ status: 'ready', room: { code, title: DEMO_TITLE, live } }),
      );
    },
    watchMyAnswer(_code, questionId, onChange) {
      const key = answerKey(questionId, myUid());
      return watch(() => readAnswer(key), onChange);
    },
    async submitAnswer(_code, questionId, value) {
      // 실제 서버처럼 잠깐 걸리게 해서 "보내는 중"을 확인할 수 있게 한다.
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      saveAnswer(questionId, myUid(), value);
    },
    async listQuestions() {
      return DEMO_QUESTIONS;
    },
    watchAnswers(_code, questionId, onChange) {
      return watch(
        () =>
          store
            .keys(`${ANSWERS}${questionId}:`)
            .map(readAnswer)
            .filter((value) => value !== null),
        onChange,
      );
    },
    async startQuestion(_code, question) {
      writeLive({
        questionId: question.id,
        type: question.type,
        text: question.text,
        options: question.options,
        open: true,
        showResult: false,
      });
    },
    async updateLive(_code, change) {
      const live = readLive();
      if (live) writeLive({ ...live, ...change });
    },
    async resetRoom() {
      store.removeAll(LIVE_KEY);
      store.removeAll(ANSWERS);
    },
  };
}
