import { expect, test } from 'vitest';
import { PRESENT, parseAnswer, parseRoom } from '../../src/data/firebase/parse';

const live = { questionId: 'q1', type: 'choice', text: '문제', options: ['가', '나'], open: true, showResult: false };

test('올바른 방은 그대로 읽는다', () => {
  const read = (extra = {}) => parseRoom('1234', { ownerUid: 't', title: '수업', live: { ...live, ...extra } });
  // 정답을 공개하기 전이거나 예전 방이면 answer가 없다.
  expect(read()).toEqual({ code: '1234', title: '수업', live: { ...live, review: false, answer: null } });
  expect(read({ answer: 1 }).live?.answer).toBe(1);
  expect(read({ answer: 5 }).live?.answer).toBeNull();
});

test('문제가 없거나 깨져 있으면 대기 상태로 본다', () => {
  for (const broken of [null, 'x', {}, { ...live, type: 'other' }, { ...live, options: [1] }, { ...live, questionId: '' }]) {
    expect(parseRoom('1234', { title: '수업', live: broken }).live).toBeNull();
  }
  expect(parseRoom('1234', undefined)).toEqual({ code: '1234', title: '', live: null });
});

test('답은 숫자와 글자만 읽는다', () => {
  expect(parseAnswer({ value: 0 })).toBe(0);
  expect(parseAnswer({ value: '봄' })).toBe('봄');
  expect(parseAnswer({ value: { a: 1 } })).toBeNull();
  expect(parseAnswer(undefined)).toBeNull();
  // 보고 있다는 표시는 답이 아니다.
  expect(parseAnswer({ value: PRESENT })).toBeNull();
});
