import { FirebaseError } from 'firebase/app';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  getDoc,
  getDocsFromServer,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type WriteBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  AnswerClosedError,
  SignInError,
  type QuizBackend,
  type QuestionDraft,
  type RoomState,
  type SavedQuestion,
  type Unsubscribe,
} from '../types';
import { throttle } from '../throttle';
import { studentDb, teacherClient, USE_EMULATOR } from './client';
import { createRetry } from './connection';
import { PRESENT, parseAnswer, parseHidden, parseLibrary, parseQuestion, parseRoom } from './parse';
import { studentId } from './student-id';

const CODE_ATTEMPTS = 20;
/** 한 번에 묶어 쓸 수 있는 문서 수(500)보다 작게 */
const BATCH_SIZE = 400;
/** 답이 한꺼번에 들어와도 화면은 1초에 두 번까지만 다시 그린다. */
const ANSWER_INTERVAL = 500;

const roomRef = (db: Firestore, code: string) => doc(db, 'rooms', code);
const questionsRef = (db: Firestore, code: string) => collection(db, 'rooms', code, 'questions');
const answersRef = (db: Firestore, code: string, questionId: string) =>
  collection(db, 'rooms', code, 'questions', questionId, 'answers');

const errorCode = (error: unknown) => (error instanceof FirebaseError ? error.code : '');

function subscribeRoom(
  db: Firestore,
  code: string,
  onChange: (state: RoomState) => void,
  allowed: (data: DocumentData) => boolean = () => true,
): Unsubscribe {
  const retry = createRetry(db);
  const stop = onSnapshot(
    roomRef(db, code),
    // 내용이 그대로여도 연결이 끊기고 이어진 것을 알기 위해 받는다. 읽기 횟수는 늘지 않는다.
    { includeMetadataChanges: true },
    (snapshot) => {
      const data = snapshot.data();
      const stale = snapshot.metadata.fromCache;
      retry(stale);
      if (data && allowed(data)) onChange({ status: 'ready', room: parseRoom(code, data), stale });
      // 서버에 닿지 못해 비어 있는 것과 정말 없는 방을 구분한다.
      else if (!data && stale) onChange({ status: 'offline' });
      else onChange({ status: 'missing' });
    },
    () => {
      retry(false);
      onChange({ status: 'error' });
    },
  );
  return () => {
    retry(false);
    stop();
  };
}

/** 서버가 저장한 내용이 화면 구독까지 돌아올 때를 기다린다. */
function settled(ref: DocumentReference): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.hasPendingWrites) return;
        resolve();
        // 첫 알림이 구독 함수가 돌아오기 전에 올 수 있어 한 박자 뒤에 끊는다.
        queueMicrotask(() => stop());
      },
      reject,
    );
  });
}

const isCode = (code: string) => /^\d{4}$/.test(code);
const randomCode = () => String(1000 + Math.floor(Math.random() * 9000));

/** 문서를 여러 묶음으로 나눠 차례로 처리한다. */
async function inBatches(
  db: Firestore,
  refs: DocumentReference[],
  apply: (batch: WriteBatch, ref: DocumentReference) => void,
) {
  for (let i = 0; i < refs.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + BATCH_SIZE)) apply(batch, ref);
    await batch.commit();
  }
}

/** 서버에 있는 답을 모두 지운다. 이 기기에 남은 목록만 보고 지우면 빠지는 답이 생긴다. */
async function deleteAnswers(db: Firestore, code: string, questionId: string) {
  const answers = await getDocsFromServer(answersRef(db, code, questionId));
  await inBatches(
    db,
    answers.docs.map((answer) => answer.ref),
    (batch, ref) => batch.delete(ref),
  );
}

/** 새 답이 들어오지 않게 진행 중인 문제부터 내린 뒤, 모든 문제의 답을 지운다. */
async function deleteAllAnswers(db: Firestore, code: string) {
  await updateDoc(roomRef(db, code), { live: null });
  const questions = await getDocsFromServer(questionsRef(db, code));
  for (const question of questions.docs) await deleteAnswers(db, code, question.id);
  return questions.docs.map((question) => question.ref);
}

/** 저장할 항목만 고른다. */
const draftFields = ({ type, text, options, answer, samples }: QuestionDraft) => ({
  type,
  text,
  options,
  answer,
  samples,
});

const sameAnswers = (a: QuestionDraft, b: QuestionDraft) =>
  a.type === b.type &&
  // 척도의 보기는 1점과 5점의 뜻이라 바꿔도 받은 점수는 그대로다.
  (a.type !== 'choice' || JSON.stringify(a.options) === JSON.stringify(b.options));

function teacherUid(): string {
  const uid = teacherClient().auth.currentUser?.uid;
  if (!uid) throw new Error('teacher is signed out');
  return uid;
}

/**
 * 선생님의 보관함. 학생이 들어올 수 없는 이름의 방을 하나 두고 그 `questions`에 저장한다.
 * 방의 문제는 방 주인만 읽고 쓸 수 있으므로 보안 규칙을 바꾸지 않아도 남에게 보이지 않는다.
 * 방 문서 자체는 누구나 읽을 수 있으니 거기에는 아무 내용도 쓰지 않는다.
 */
const libraryCode = (uid: string) => `library-${uid}`;
const libraryRef = (db: Firestore, uid: string) => questionsRef(db, libraryCode(uid));
const roomEntryId = (code: string) => `room-${code}`;

const openLibraries = new Map<string, Promise<void>>();
/** 규칙이 방 주인을 확인하므로, 보관함을 읽거나 쓰기 전에 방 문서가 있어야 한다. */
async function openLibrary() {
  const { db } = teacherClient();
  const uid = teacherUid();
  let opening = openLibraries.get(uid);
  if (!opening) {
    opening = (async () => {
      const ref = roomRef(db, libraryCode(uid));
      if (!(await getDoc(ref)).exists()) await setDoc(ref, { ownerUid: uid, title: '', live: null });
    })();
    openLibraries.set(uid, opening);
    opening.catch(() => openLibraries.delete(uid));
  }
  await opening;
  return { db, uid, library: libraryRef(db, uid) };
}

const roomEntry = (code: string, title: string) => ({ kind: 'room', code, title, order: Date.now() });

/** 방의 문제 목록 끝에 순서대로 더한다. */
function putQuestions(batch: WriteBatch, db: Firestore, code: string, drafts: QuestionDraft[]) {
  const now = Date.now();
  drafts.forEach((draft, index) =>
    batch.set(doc(questionsRef(db, code)), { order: now + index, ...draftFields(draft) }),
  );
}

export function createFirebaseBackend(): QuizBackend {
  return {
    watchRoom(code, onChange) {
      if (!isCode(code)) {
        onChange({ status: 'missing' });
        return () => {};
      }
      return subscribeRoom(studentDb(), code, onChange);
    },

    watchMyAnswer(code, questionId, onChange) {
      return onSnapshot(
        doc(answersRef(studentDb(), code, questionId), studentId(code)),
        { includeMetadataChanges: true },
        (snapshot) => {
          // 서버가 확인하기 전의 값은 "제출됨"으로 보이면 안 된다.
          if (snapshot.metadata.hasPendingWrites) return;
          if (!snapshot.exists() && snapshot.metadata.fromCache) return;
          onChange(parseAnswer(snapshot.data()));
        },
        () => onChange(null),
      );
    },

    async markPresent(code, questionId) {
      const db = studentDb();
      const ref = doc(answersRef(db, code, questionId), studentId(code));
      // 같은 휴대폰의 다른 탭에서 낸 답을 덮어쓰지 않도록 없을 때만 쓴다.
      await runTransaction(db, async (transaction) => {
        if ((await transaction.get(ref)).exists()) return;
        transaction.set(ref, { value: PRESENT, at: serverTimestamp() });
      });
    },

    async submitAnswer(code, questionId, value) {
      const ref = doc(answersRef(studentDb(), code, questionId), studentId(code));
      try {
        await setDoc(ref, { value, at: serverTimestamp() });
      } catch (error) {
        // 규칙은 마감된 문제와 지나간 문제의 답을 거부한다.
        if (errorCode(error) === 'permission-denied') throw new AnswerClosedError();
        throw error;
      }
      await settled(ref);
    },

    watchTeacher(onChange) {
      return onAuthStateChanged(teacherClient().auth, (user) =>
        onChange({ status: user ? 'signedIn' : 'signedOut' }),
      );
    },

    async signInTeacher() {
      const { auth } = teacherClient();
      try {
        if (USE_EMULATOR) {
          // 가상 서버는 구글 창 없이 시험용 계정을 받아 준다.
          const account = JSON.stringify({ sub: 'teacher', email: 'teacher@example.com', email_verified: true });
          await signInWithCredential(auth, GoogleAuthProvider.credential(account));
          return;
        }
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithPopup(auth, provider);
      } catch (error) {
        const code = errorCode(error);
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          throw new SignInError('cancelled');
        }
        if (code === 'auth/popup-blocked') throw new SignInError('popupBlocked');
        if (code === 'auth/network-request-failed') throw new SignInError('network');
        console.error(error);
        throw new SignInError('unknown');
      }
    },

    signOutTeacher: () => signOut(teacherClient().auth),

    watchLibrary(onChange, onError) {
      let stop: Unsubscribe | null = null;
      let cancelled = false;
      openLibrary().then(({ library }) => {
        if (cancelled) return;
        stop = onSnapshot(
          library,
          (snapshot) =>
            onChange(parseLibrary(snapshot.docs.map((entry) => ({ id: entry.id, data: entry.data() })))),
          onError,
        );
      }, () => !cancelled && onError());
      return () => {
        cancelled = true;
        stop?.();
      };
    },

    async saveLibraryQuestion(draft, id) {
      const { library } = await openLibrary();
      if (id) await updateDoc(doc(library, id), draftFields(draft));
      else await setDoc(doc(library), { kind: 'question', order: Date.now(), ...draftFields(draft) });
    },

    async deleteLibraryQuestion(id) {
      const { db, library } = await openLibrary();
      const entries = await getDocsFromServer(library);
      const batch = writeBatch(db);
      batch.delete(doc(library, id));
      for (const entry of entries.docs) {
        const { kind, questionIds } = entry.data();
        if (kind === 'group' && Array.isArray(questionIds) && questionIds.includes(id)) {
          batch.update(entry.ref, { questionIds: arrayRemove(id) });
        }
      }
      await batch.commit();
    },

    async copyToLibrary(drafts) {
      const { db, library } = await openLibrary();
      const key = ({ type, text, options, answer }: QuestionDraft) =>
        JSON.stringify([type, text, options, answer]);
      const entries = await getDocsFromServer(library);
      const saved = parseLibrary(entries.docs.map((entry) => ({ id: entry.id, data: entry.data() })));
      const known = new Set(saved.questions.map(key));
      const added = drafts.filter((draft) => !known.has(key(draft)) && known.add(key(draft)));
      const batch = writeBatch(db);
      // 최근 것이 위에 오므로, 방에서의 순서대로 보이게 거꾸로 센다.
      const last = Date.now() + added.length;
      added.forEach((draft, index) =>
        batch.set(doc(library), { kind: 'question', order: last - index, ...draftFields(draft) }),
      );
      await batch.commit();
      return added.length;
    },

    async saveGroup({ title, questionIds }, id) {
      const { library } = await openLibrary();
      if (id) await updateDoc(doc(library, id), { title, questionIds });
      else await setDoc(doc(library), { kind: 'group', order: Date.now(), title, questionIds });
    },

    async deleteGroup(id) {
      const { library } = await openLibrary();
      await deleteDoc(doc(library, id));
    },

    async rememberRoom(code) {
      const { db, uid, library } = await openLibrary();
      const room = (await getDoc(roomRef(db, code))).data();
      if (room?.ownerUid !== uid) return;
      await setDoc(doc(library, roomEntryId(code)), roomEntry(code, parseRoom(code, room).title));
    },

    async createRoom(title, questions) {
      const { db, uid: ownerUid, library } = await openLibrary();
      for (let i = 0; i < CODE_ATTEMPTS; i++) {
        const code = randomCode();
        const ref = roomRef(db, code);
        const created = await runTransaction(db, async (transaction) => {
          if ((await transaction.get(ref)).exists()) return false;
          transaction.set(ref, { ownerUid, title, live: null });
          return true;
        });
        if (!created) continue;
        try {
          // 규칙이 방 주인을 확인하므로 방을 만든 다음에 문제를 넣는다.
          const batch = writeBatch(db);
          putQuestions(batch, db, code, questions);
          batch.set(doc(library, roomEntryId(code)), roomEntry(code, title));
          await batch.commit();
        } catch (error) {
          // 문제가 빠진 방을 남기지 않는다.
          await deleteDoc(ref).catch(() => {});
          throw error;
        }
        return code;
      }
      throw new Error('no free room code');
    },

    watchOwnRoom(code, onChange) {
      if (!isCode(code)) {
        onChange({ status: 'missing' });
        return () => {};
      }
      const uid = teacherUid();
      return subscribeRoom(teacherClient().db, code, onChange, (data) => data.ownerUid === uid);
    },

    watchAnswers(code, questionId, onChange, onError) {
      const answers = throttle(onChange, ANSWER_INTERVAL);
      const stop = onSnapshot(
        answersRef(teacherClient().db, code, questionId),
        (snapshot) =>
          answers.push({
            values: snapshot.docs
              .map((answer) => parseAnswer(answer.data()))
              .filter((value) => value !== null),
            present: snapshot.size,
          }),
        onError,
      );
      return () => {
        answers.cancel();
        stop();
      };
    },

    watchHiddenWords(code, questionId, onChange, onError) {
      return onSnapshot(
        doc(questionsRef(teacherClient().db, code), questionId),
        (snapshot) => onChange(parseHidden(snapshot.data())),
        onError,
      );
    },

    async hideWord(code, questionId, word) {
      const question = doc(questionsRef(teacherClient().db, code), questionId);
      await updateDoc(question, { hidden: arrayUnion(word) });
    },

    async showAllWords(code, questionId) {
      await updateDoc(doc(questionsRef(teacherClient().db, code), questionId), { hidden: [] });
    },

    watchQuestions(code, onChange, onError) {
      return onSnapshot(
        questionsRef(teacherClient().db, code),
        (snapshot) =>
          onChange(
            snapshot.docs
              .map((question) => parseQuestion(question.id, question.data()))
              .filter((question): question is SavedQuestion => question !== null)
              .sort((a, b) => a.order - b.order),
          ),
        onError,
      );
    },

    async addQuestion(code, draft) {
      const ref = doc(questionsRef(teacherClient().db, code));
      const order = Date.now();
      await setDoc(ref, { order, ...draftFields(draft) });
      return { id: ref.id, order, ...draftFields(draft), asked: false };
    },

    async addQuestions(code, drafts) {
      const { db } = teacherClient();
      const batch = writeBatch(db);
      putQuestions(batch, db, code, drafts);
      await batch.commit();
    },

    async updateQuestion(code, question, draft) {
      const { db } = teacherClient();
      const ref = doc(questionsRef(db, code), question.id);
      if (sameAnswers(question, draft)) {
        await updateDoc(ref, draftFields(draft));
        return;
      }
      await deleteAnswers(db, code, question.id);
      await updateDoc(ref, { ...draftFields(draft), hidden: [], askedAt: deleteField() });
    },

    async deleteQuestion(code, questionId) {
      const { db } = teacherClient();
      // 문서를 지워도 그 아래 답은 남으므로 답부터 지운다.
      await deleteAnswers(db, code, questionId);
      await deleteDoc(doc(questionsRef(db, code), questionId));
    },

    async swapQuestions(code, a, b) {
      const { db } = teacherClient();
      const batch = writeBatch(db);
      batch.update(doc(questionsRef(db, code), a.id), { order: b.order });
      batch.update(doc(questionsRef(db, code), b.id), { order: a.order });
      await batch.commit();
    },

    async startQuestion(code, { id, type, text, options }, showResult) {
      const { db } = teacherClient();
      const batch = writeBatch(db);
      batch.update(doc(questionsRef(db, code), id), { askedAt: Date.now() });
      batch.update(roomRef(db, code), {
        // 정답은 선생님이 공개할 때만 넣는다. 방 문서는 학생이 읽기 때문이다.
        live: { questionId: id, type, text, options, open: true, showResult, review: false, answer: null },
      });
      await batch.commit();
    },

    async reviewQuestion(code, { id, type, text, options }) {
      await updateDoc(roomRef(teacherClient().db, code), {
        live: { questionId: id, type, text, options, open: false, showResult: true, review: true, answer: null },
      });
    },

    async countAnswers(code, questionId) {
      const { db } = teacherClient();
      const ids = questionId
        ? [questionId]
        : (await getDocsFromServer(questionsRef(db, code))).docs.map((question) => question.id);
      const counts = await Promise.all(
        ids.map(async (id) => {
          const answered = query(answersRef(db, code, id), where('value', '!=', PRESENT));
          return (await getCountFromServer(answered)).data().count;
        }),
      );
      return counts.reduce((sum, count) => sum + count, 0);
    },

    async clearAnswers(code) {
      const { db } = teacherClient();
      const questions = await deleteAllAnswers(db, code);
      // 숨긴 단어에도 학생이 쓴 글자가 있으므로 함께 지운다.
      await inBatches(db, questions, (batch, ref) =>
        batch.update(ref, { hidden: [], askedAt: deleteField() }),
      );
    },

    async deleteRoom(code) {
      const { db, library } = await openLibrary();
      const questions = await deleteAllAnswers(db, code);
      await inBatches(db, questions, (batch, ref) => batch.delete(ref));
      const batch = writeBatch(db);
      batch.delete(roomRef(db, code));
      batch.delete(doc(library, roomEntryId(code)));
      await batch.commit();
    },

    async updateLive(code, change) {
      const fields = Object.entries(change).map(([key, value]) => [`live.${key}`, value]);
      await updateDoc(roomRef(teacherClient().db, code), Object.fromEntries(fields));
    },

    async endQuestion(code) {
      await updateDoc(roomRef(teacherClient().db, code), { live: null });
    },
  };
}
