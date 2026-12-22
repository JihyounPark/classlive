import { useEffect, useState } from 'react';
import { backend, type AnswerValue, type RoomState, type TeacherState } from './index';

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
