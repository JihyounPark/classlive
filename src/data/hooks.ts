import { createContext, useContext, useEffect, useState } from 'react';
import {
  backend,
  timeLeft,
  type AnswerState,
  type AnswerValue,
  type Library,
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

export function useRoom(code: string): RoomState {
  const [state, setState] = useState<RoomState>({ status: 'loading' });
  useEffect(() => {
    setState({ status: 'loading' });
    return backend.watchRoom(code, setState);
  }, [code]);
  return state;
}

export function useOwnRoom(code: string): RoomState {
  const [state, setState] = useState<RoomState>({ status: 'loading' });
  useEffect(() => {
    setState({ status: 'loading' });
    return backend.watchOwnRoom(code, setState);
  }, [code]);
  return state;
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
  return { library, failed };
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
  return { results, failed };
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
  return { questions, failed };
}
