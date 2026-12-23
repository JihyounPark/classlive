import { useEffect, useState } from 'react';
import {
  backend,
  type AnswerValue,
  type Library,
  type RoomState,
  type SavedQuestion,
  type TeacherState,
} from './index';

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

export function useAnswers(code: string, questionId: string) {
  const [values, setValues] = useState<AnswerValue[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setValues([]);
    setFailed(false);
    return backend.watchAnswers(code, questionId, setValues, () => setFailed(true));
  }, [code, questionId]);
  return { values, failed };
}

/** hidden이 null이면 아직 읽는 중 */
export function useHiddenWords(code: string, questionId: string) {
  const [hidden, setHidden] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setHidden(null);
    setFailed(false);
    return backend.watchHiddenWords(code, questionId, setHidden, () => setFailed(true));
  }, [code, questionId]);
  return { hidden, failed };
}

/** library가 null이면 아직 읽는 중 */
export function useLibrary() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => backend.watchLibrary(setLibrary, () => setFailed(true)), []);
  return { library, failed };
}

/** questions가 null이면 아직 읽는 중 */
export function useQuestions(code: string) {
  const [questions, setQuestions] = useState<SavedQuestion[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setQuestions(null);
    setFailed(false);
    return backend.watchQuestions(code, setQuestions, () => setFailed(true));
  }, [code]);
  return { questions, failed };
}
