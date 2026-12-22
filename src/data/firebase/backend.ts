import { FirebaseError } from 'firebase/app';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  getDocsFromServer,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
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
import { studentDb, teacherClient, USE_EMULATOR } from './client';
import { parseAnswer, parseHidden, parseQuestion, parseRoom } from './parse';
import { studentId } from './student-id';

const CODE_ATTEMPTS = 20;
/** 한 번에 묶어 쓸 수 있는 문서 수(500)보다 작게 */
const BATCH_SIZE = 400;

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
  return onSnapshot(
    roomRef(db, code),
    (snapshot) => {
      const data = snapshot.data();
      if (data && allowed(data)) onChange({ status: 'ready', room: parseRoom(code, data) });
      // 서버에 닿지 못해 비어 있는 것과 정말 없는 방을 구분한다.
      else if (!data && snapshot.metadata.fromCache) onChange({ status: 'offline' });
      else onChange({ status: 'missing' });
    },
    () => onChange({ status: 'error' }),
  );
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

const sameAnswers = (a: QuestionDraft, b: QuestionDraft) =>
  a.type === b.type &&
  // 척도의 보기는 1점과 5점의 뜻이라 바꿔도 받은 점수는 그대로다.
  (a.type !== 'choice' || JSON.stringify(a.options) === JSON.stringify(b.options));

function teacherUid(): string {
  const uid = teacherClient().auth.currentUser?.uid;
  if (!uid) throw new Error('teacher is signed out');
  return uid;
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

    async createRoom(title) {
      const { db } = teacherClient();
      const ownerUid = teacherUid();
      for (let i = 0; i < CODE_ATTEMPTS; i++) {
        const code = randomCode();
        const ref = roomRef(db, code);
        const created = await runTransaction(db, async (transaction) => {
          if ((await transaction.get(ref)).exists()) return false;
          transaction.set(ref, { ownerUid, title, live: null });
          return true;
        });
        if (created) return code;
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
      return onSnapshot(
        answersRef(teacherClient().db, code, questionId),
        (snapshot) =>
          onChange(
            snapshot.docs
              .map((answer) => parseAnswer(answer.data()))
              .filter((value) => value !== null),
          ),
        onError,
      );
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

    async addQuestion(code, { type, text, options }) {
      const ref = doc(questionsRef(teacherClient().db, code));
      const order = Date.now();
      await setDoc(ref, { order, type, text, options });
      return { id: ref.id, order, type, text, options, asked: false };
    },

    async updateQuestion(code, question, { type, text, options }) {
      const { db } = teacherClient();
      const ref = doc(questionsRef(db, code), question.id);
      if (sameAnswers(question, { type, text, options })) {
        await updateDoc(ref, { type, text, options });
        return;
      }
      await deleteAnswers(db, code, question.id);
      await updateDoc(ref, { type, text, options, hidden: [], askedAt: deleteField() });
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

    async startQuestion(code, { id, type, text, options }) {
      const { db } = teacherClient();
      const batch = writeBatch(db);
      batch.update(doc(questionsRef(db, code), id), { askedAt: Date.now() });
      batch.update(roomRef(db, code), {
        live: { questionId: id, type, text, options, open: true, showResult: false },
      });
      await batch.commit();
    },

    async countAnswers(code, questionId) {
      const { db } = teacherClient();
      const ids = questionId
        ? [questionId]
        : (await getDocsFromServer(questionsRef(db, code))).docs.map((question) => question.id);
      const counts = await Promise.all(
        ids.map(async (id) => (await getCountFromServer(answersRef(db, code, id))).data().count),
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
      const { db } = teacherClient();
      const questions = await deleteAllAnswers(db, code);
      await inBatches(db, questions, (batch, ref) => batch.delete(ref));
      await deleteDoc(roomRef(db, code));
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
