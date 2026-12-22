import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';

const ROOM = 'rooms/1234';
const ANSWERS = `${ROOM}/questions/q1/answers`;
const room = { ownerUid: 't', title: '수업', live: { questionId: 'q1', open: true, showResult: false } };

let env: RulesTestEnvironment;
const dbs = new Map<string, ReturnType<typeof connect>>();
function connect(uid: string, provider: 'google.com' | 'anonymous') {
  return env.authenticatedContext(uid, { firebase: { sign_in_provider: provider } }).firestore();
}
function db(uid: string) {
  const found = dbs.get(uid) ?? connect(uid, uid.startsWith('t') ? 'google.com' : 'anonymous');
  dbs.set(uid, found);
  return found;
}
const answer = (value: unknown, extra = {}) => ({ value, at: serverTimestamp(), ...extra });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-classlive-rules',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await assertSucceeds(setDoc(doc(db('t'), ROOM), room));
});
afterAll(() => env.cleanup());

test('방은 구글로 로그인한 선생님만 만들고, 남의 방은 바꿀 수 없다', async () => {
  await assertFails(setDoc(doc(db('a'), 'rooms/5678'), { ...room, ownerUid: 'a' }));
  await assertFails(setDoc(doc(db('t2'), ROOM), { ...room, ownerUid: 't2' }));
  await assertFails(updateDoc(doc(db('a'), ROOM), { 'live.open': true }));
  await assertFails(deleteDoc(doc(db('t2'), ROOM)));
});

test('방은 번호를 아는 로그인 사용자만 하나씩 읽는다', async () => {
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), ROOM)));
  await assertSucceeds(getDoc(doc(db('a'), ROOM)));
  await assertFails(getDocs(collection(db('a'), 'rooms')));
});

test('학생은 다음 문제를 미리 볼 수 없다', async () => {
  await assertSucceeds(setDoc(doc(db('t'), `${ROOM}/questions/q2`), { text: '다음' }));
  await assertFails(getDocs(collection(db('a'), `${ROOM}/questions`)));
  await assertFails(getDoc(doc(db('a'), `${ROOM}/questions/q2`)));
  await assertSucceeds(deleteDoc(doc(db('t'), `${ROOM}/questions/q2`)));
});

test('학생은 자기 답만 쓰고 고치고 읽는다', async () => {
  await assertSucceeds(setDoc(doc(db('a'), `${ANSWERS}/a`), answer('봄')));
  await assertSucceeds(setDoc(doc(db('a'), `${ANSWERS}/a`), answer(3)));
  await assertSucceeds(getDoc(doc(db('a'), `${ANSWERS}/a`)));
  await assertFails(setDoc(doc(db('a'), `${ANSWERS}/b`), answer('봄')));
  await assertFails(getDoc(doc(db('b'), `${ANSWERS}/a`)));
  await assertFails(getDocs(collection(db('a'), ANSWERS)));
  await assertFails(deleteDoc(doc(db('a'), `${ANSWERS}/a`)));
  await assertSucceeds(getDocs(collection(db('t'), ANSWERS)));
  await assertFails(setDoc(doc(db('t'), `${ANSWERS}/z`), answer('봄')));
  await assertSucceeds(deleteDoc(doc(db('t'), `${ANSWERS}/a`)));
});

test('형식에 맞지 않는 답은 거부한다', async () => {
  const mine = doc(db('b'), `${ANSWERS}/b`);
  await assertFails(setDoc(mine, answer('가'.repeat(41))));
  await assertFails(setDoc(mine, answer(11)));
  await assertFails(setDoc(mine, answer('봄', { name: '이름' })));
});

test('마감 뒤와 지금 문제가 아닌 곳에는 답할 수 없다', async () => {
  await assertFails(setDoc(doc(db('a'), `${ROOM}/questions/q2/answers/a`), answer(0)));
  await assertSucceeds(updateDoc(doc(db('t'), ROOM), { 'live.open': false }));
  await assertFails(setDoc(doc(db('a'), `${ANSWERS}/a`), answer(0)));
  await assertSucceeds(updateDoc(doc(db('t'), ROOM), { live: null }));
  await assertFails(setDoc(doc(db('a'), `${ANSWERS}/a`), answer(0)));
});

test('학생 120명이 동시에 내도 선생님 화면에 모두 도착한다', async () => {
  let seen = 0;
  const stop = onSnapshot(collection(db('t'), ANSWERS), (snapshot) => (seen = snapshot.size));
  await Promise.all(
    Array.from({ length: 120 }, (_, i) =>
      assertSucceeds(setDoc(doc(db(`s${i}`), `${ANSWERS}/s${i}`), answer(i % 4))),
    ),
  );
  await expect.poll(() => seen, { timeout: 20_000 }).toBe(120);
  stop();
});
