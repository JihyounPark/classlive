import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLang } from '../i18n';
import { collectEnglish, localize, missingEnglish } from './english';
import { useTranslator, wantEnglish } from './translator';
import {
  backend,
  timeLeft,
  type AnswerState,
  type AnswerValue,
  type EnglishText,
  type Library,
  type LiveQuestion,
  type QuestionDraft,
  type QuestionResult,
  type RoomBackend,
  type RoomState,
  type SavedQuestion,
  type TeacherState,
  type Timer,
} from './index';

/** 방을 진행하는 화면이 쓰는 저장소. 연습할 때는 가상 학생이 답하는 것으로 바꿔 끼운다. */
export const RoomBackendContext = createContext<RoomBackend>(backend);
export const useRoomBackend = () => useContext(RoomBackendContext);

/** 진행 중인 문제를 화면의 말로 바꾼다. */
export function useLocalLive(live: LiveQuestion | null): LiveQuestion | null {
  const lang = useLang();
  const { version } = useTranslator();
  return useMemo(() => {
    if (!live) return null;
    const { text, options, en } = live;
    // 교사 화면에서는 방에 적기 전의 번역도 바로 보인다.
    return lang === 'en' && en ? { ...live, ...en, original: { text, options } } : localize(live, lang);
    // 번역을 마칠 때마다 다시 바꾼다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, lang, version]);
}

export function useLocalRoom(state: RoomState): RoomState {
  const live = useLocalLive(state.status === 'ready' ? state.room.live : null);
  return useMemo(
    () => (state.status === 'ready' ? { ...state, room: { ...state.room, live } } : state),
    [state, live],
  );
}

/** 같은 번역을 여러 화면이 함께 저장하지 않게 한다. */
const saving = new Set<string>();

/**
 * 문제를 화면의 말로 바꾸고, 영어가 없는 글은 번역을 맡긴다.
 * 한국어 화면에서도 번역기를 이미 내려받았으면 조용히 옮겨 둔다. 영어로 보는 학생이 있을 수 있기 때문이다.
 * save는 함수가 바뀌어도 다시 하지 않으므로 처음 준 것으로 충분하다.
 */
function useTranslated<T extends QuestionDraft & { id: string }>(
  questions: T[] | null,
  place?: string,
  save?: (id: string, english: EnglishText[]) => Promise<void>,
): T[] | null {
  const lang = useLang();
  const { version } = useTranslator();
  useEffect(() => {
    if (questions) wantEnglish(questions.flatMap(missingEnglish), lang === 'ko');
  }, [questions, lang]);
  useEffect(() => {
    if (!questions || !save) return;
    for (const question of questions) {
      const english = collectEnglish(question);
      const added = english.filter(({ from }) => !question.english?.some((entry) => entry.from === from));
      // 한 문제를 다 옮긴 뒤에 한 번만 쓴다. 한국어로만 쓰는 선생님의 문제는 건드리지 않는다.
      if (added.length === 0 || missingEnglish(question).length > 0) continue;
      if (lang === 'ko' && version === 0) continue;
      const key = JSON.stringify([place, question.id, added]);
      if (saving.has(key)) continue;
      saving.add(key);
      // 저장하지 못해도 화면에는 보이고, 다음에 열 때 다시 저장한다.
      save(question.id, added).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, version, lang, place]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => questions && questions.map((question) => localize(question, lang)), [questions, lang, version]);
}

export function useRoom(code: string): RoomState {
  const [state, setState] = useState<RoomState>({ status: 'loading' });
  useEffect(() => {
    setState({ status: 'loading' });
    return backend.watchRoom(code, setState);
  }, [code]);
  return useLocalRoom(state);
}

export function useOwnRoom(code: string): RoomState {
  const [state, setState] = useState<RoomState>({ status: 'loading' });
  useEffect(() => {
    setState({ status: 'loading' });
    return backend.watchOwnRoom(code, setState);
  }, [code]);
  return useLocalRoom(state);
}

export function useTeacher(): TeacherState {
  const [state, setState] = useState<TeacherState>({ status: 'loading' });
  useEffect(() => backend.watchTeacher(setState), []);
  return state;
}

/** undefined는 아직 읽는 중, null은 낸 답이 없음. */
export function useMyAnswer(code: string, questionId: string) {
  const [value, setValue] = useState<AnswerValue | null | undefined>(undefined);
  useEffect(() => {
    setValue(undefined);
    return backend.watchMyAnswer(code, questionId, setValue);
  }, [code, questionId]);
  return value;
}

const NO_ANSWERS: AnswerState = { values: [], present: 0 };

/** 답이 모이는 자리를 지켜본다. null이면 읽지 않는다. */
export function useAnswers(code: string, questionId: string | null) {
  const room = useRoomBackend();
  const [state, setState] = useState<AnswerState>(NO_ANSWERS);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setState(NO_ANSWERS);
    setFailed(false);
    if (questionId === null) return;
    return room.watchAnswers(code, questionId, setState, () => setFailed(true));
  }, [room, code, questionId]);
  return { ...state, failed };
}

/** 입장한 학생 수. null이면 아직 읽는 중이거나 셀 수 없다. */
export function useJoined(code: string): number | null {
  const room = useRoomBackend();
  const [joined, setJoined] = useState<number | null>(null);
  useEffect(() => {
    setJoined(null);
    return room.watchJoined(code, setJoined, () => setJoined(null));
  }, [room, code]);
  return joined;
}

/** 남은 시간(밀리초). 시간 제한이 없으면 null */
export function useTimeLeft(timer: Timer | null): number | null {
  const [now, setNow] = useState(Date.now);
  const endsAt = timer?.endsAt ?? null;
  useEffect(() => {
    if (endsAt === null) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(tick);
  }, [endsAt]);
  return timer && timeLeft(timer, now);
}

/** hidden이 null이면 아직 읽는 중 */
export function useHiddenWords(code: string, questionId: string) {
  const room = useRoomBackend();
  const [hidden, setHidden] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setHidden(null);
    setFailed(false);
    return room.watchHiddenWords(code, questionId, setHidden, () => setFailed(true));
  }, [room, code, questionId]);
  return { hidden, failed };
}

/** library가 null이면 아직 읽는 중 */
export function useLibrary() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => backend.watchLibrary(setLibrary, () => setFailed(true)), []);
  const questions = useTranslated(library?.questions ?? null, 'library', (id, english) =>
    backend.saveEnglish(null, id, english),
  );
  const local = useMemo(() => library && questions && { ...library, questions }, [library, questions]);
  return { library: local, failed };
}

/** 여러 방의 결과를 한 번에 읽는다. 방은 열지 않는다. null이면 아직 읽는 중 */
export function useResults(codes: string[]) {
  const [results, setResults] = useState<Map<string, QuestionResult[]> | null>(null);
  const [failed, setFailed] = useState(false);
  const key = codes.join(' ');
  useEffect(() => {
    let current = true;
    setResults(null);
    setFailed(false);
    const list = key ? key.split(' ') : [];
    Promise.all(list.map(async (code) => [code, await backend.readResults(code)] as const)).then(
      (all) => current && setResults(new Map(all)),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [key]);
  // 옛 방의 결과는 보기만 하므로 번역을 저장하지 않는다.
  const all = useMemo(() => results && [...results.values()].flat().map(({ question }) => question), [results]);
  const questions = useTranslated(all);
  const local = useMemo(() => {
    if (!results || !questions) return null;
    const shown = new Map(all!.map((question, index) => [question, questions[index]!]));
    return new Map(
      [...results].map(([code, list]) => [
        code,
        list.map((result) => ({ ...result, question: shown.get(result.question) ?? result.question })),
      ]),
    );
  }, [results, all, questions]);
  return { results: local, failed };
}

/** questions가 null이면 아직 읽는 중 */
export function useQuestions(code: string) {
  const room = useRoomBackend();
  const [questions, setQuestions] = useState<SavedQuestion[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setQuestions(null);
    setFailed(false);
    return room.watchQuestions(code, setQuestions, () => setFailed(true));
  }, [room, code]);
  // 연습은 저장하지 않는다.
  const save = room === backend ? (id: string, english: EnglishText[]) => backend.saveEnglish(code, id, english) : undefined;
  return { questions: useTranslated(questions, code, save), failed };
}
