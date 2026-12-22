import { beforeEach, expect, test, vi } from 'vitest';
import { AnswerClosedError, type AnswerValue, type RoomState } from '../../src/data';
import { createDemoBackend } from '../../src/data/demo/backend';
import { DEMO_CODE, DEMO_QUESTIONS } from '../../src/data/demo/sample';
import { pickWeighted, startVirtualStudents } from '../../src/data/demo/virtual-students';

const backend = createDemoBackend(0);
const [q1, q2] = DEMO_QUESTIONS as [(typeof DEMO_QUESTIONS)[0], (typeof DEMO_QUESTIONS)[0]];

beforeEach(() => localStorage.clear());

test('없는 방 번호는 missing으로 알린다', () => {
  const seen: RoomState[] = [];
  backend.watchRoom('9999', (state) => seen.push(state));
  expect(seen).toEqual([{ status: 'missing' }]);
});

test('답을 고쳐도 응답 수는 늘지 않는다', async () => {
  let values: AnswerValue[] = [];
  await backend.startQuestion(DEMO_CODE, q1);
  const stop = backend.watchAnswers(DEMO_CODE, q1.id, (next) => (values = next));
  await backend.submitAnswer(DEMO_CODE, q1.id, 0);
  await backend.submitAnswer(DEMO_CODE, q1.id, 2);
  expect(values).toEqual([2]);
  stop();
});

test('마감 후와 지나간 문제에는 답할 수 없다', async () => {
  await backend.startQuestion(DEMO_CODE, q1);
  await backend.updateLive(DEMO_CODE, { open: false });
  await expect(backend.submitAnswer(DEMO_CODE, q1.id, 0)).rejects.toThrow(AnswerClosedError);
  await backend.startQuestion(DEMO_CODE, q2);
  await expect(backend.submitAnswer(DEMO_CODE, q1.id, 0)).rejects.toThrow(AnswerClosedError);
});

test('저장된 값이 깨져 있어도 대기 상태로 열린다', () => {
  localStorage.setItem('classlive-demo:live', '{broken');
  const seen: RoomState[] = [];
  backend.watchRoom(DEMO_CODE, (state) => seen.push(state));
  expect(seen[0]).toMatchObject({ status: 'ready', room: { live: null } });
});

test('가상 학생은 한 번씩만 답하고, 마감되면 멈춘다', async () => {
  vi.useFakeTimers();
  let values: AnswerValue[] = [];
  await backend.startQuestion(DEMO_CODE, q1);
  const unwatch = backend.watchAnswers(DEMO_CODE, q1.id, (next) => (values = next));
  const stop = startVirtualStudents();
  vi.advanceTimersByTime(5_000);
  expect(values).toHaveLength(10);
  await backend.updateLive(DEMO_CODE, { open: false });
  vi.advanceTimersByTime(5_000);
  expect(values).toHaveLength(10);
  await backend.updateLive(DEMO_CODE, { open: true });
  vi.advanceTimersByTime(60_000);
  expect(values).toHaveLength(28);
  stop();
  unwatch();
  vi.useRealTimers();
});

test('비율에 따라 보기를 고른다', () => {
  expect(pickWeighted([1, 3], 0.1)).toBe(0);
  expect(pickWeighted([1, 3], 0.3)).toBe(1);
  expect(pickWeighted([1, 3], 0.999)).toBe(1);
});
