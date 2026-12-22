import { useEffect, useState } from 'react';
import { backend, type AnswerValue, type Question, type RoomState } from './index';

export function useRoom(code: string): RoomState {
  const [state, setState] = useState<RoomState>({ status: 'loading' });
  useEffect(() => {
    setState({ status: 'loading' });
    return backend.watchRoom(code, setState);
  }, [code]);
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

export function useAnswers(code: string, questionId: string): AnswerValue[] {
  const [values, setValues] = useState<AnswerValue[]>([]);
  useEffect(() => {
    setValues([]);
    return backend.watchAnswers(code, questionId, setValues);
  }, [code, questionId]);
  return values;
}

export function useQuestions(code: string): Question[] | null {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  useEffect(() => {
    let active = true;
    void backend.listQuestions(code).then((list) => {
      if (active) setQuestions(list);
    });
    return () => {
      active = false;
    };
  }, [code]);
  return questions;
}
