import { FirebaseError } from 'firebase/app';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';
import {
  AnswerClosedError,
  SignInError,
  type QuizBackend,
  type RoomState,
  type Unsubscribe,
} from '../types';
import { studentClient, teacherClient, USE_EMULATOR } from './client';
import { parseAnswer, parseRoom } from './parse';

const RETRY_MS = 3_000;
const CODE_ATTEMPTS = 20;

const roomRef = (db: Firestore, code: string) => doc(db, 'rooms', code);
const questionsRef = (db: Firestore, code: string) => collection(db, 'rooms', code, 'questions');
const answersRef = (db: Firestore, code: string, questionId: string) =>
  collection(db, 'rooms', code, 'questions', questionId, 'answers');

const errorCode = (error: unknown) => (error instanceof FirebaseError ? error.code : '');

let signingIn: Promise<string> | undefined;

/** 학생은 처음 한 번만 익명으로 로그인하고, 새로고침해도 같은 사람으로 남는다. */
function studentUid(): Promise<string> {
  signingIn ??= (async () => {
    const { auth } = studentClient();
    await auth.authStateReady();
    return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
  })().catch((error: unknown) => {
    signingIn = undefined;
    throw error;
  });
  return signingIn;
}

/** 로그인한 뒤 구독을 시작한다. 인터넷이 없으면 연결될 때까지 다시 시도한다. */
function afterStudentSignIn(
  start: (uid: string) => Unsubscribe,
  onProblem: (status: 'offline' | 'error') => void,
): Unsubscribe {
  let stopped = false;
  let stop: Unsubscribe = () => {};
  const attempt = () => {
    studentUid().then(
      (uid) => {
        if (!stopped) stop = start(uid);
      },
      (error: unknown) => {
        if (stopped) return;
        if (errorCode(error) !== 'auth/network-request-failed') {
          onProblem('error');
          return;
        }
        onProblem('offline');
        const timer = setTimeout(attempt, RETRY_MS);
        stop = () => clearTimeout(timer);
      },
    );
  };
  attempt();
  return () => {
    stopped = true;
    stop();
  };
}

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
      return afterStudentSignIn(
        () => subscribeRoom(studentClient().db, code, onChange),
        (status) => onChange({ status }),
      );
    },

    watchMyAnswer(code, questionId, onChange) {
      return afterStudentSignIn(
        (uid) =>
          onSnapshot(
            doc(answersRef(studentClient().db, code, questionId), uid),
            { includeMetadataChanges: true },
            (snapshot) => {
              // 서버가 확인하기 전의 값은 "제출됨"으로 보이면 안 된다.
              if (snapshot.metadata.hasPendingWrites) return;
              if (!snapshot.exists() && snapshot.metadata.fromCache) return;
              onChange(parseAnswer(snapshot.data()));
            },
            () => onChange(null),
          ),
        () => {},
      );
    },

    async submitAnswer(code, questionId, value) {
      const uid = await studentUid();
      const ref = doc(answersRef(studentClient().db, code, questionId), uid);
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

    async startQuestion(code, { type, text, options }) {
      const { db } = teacherClient();
      const question = doc(questionsRef(db, code));
      const batch = writeBatch(db);
      batch.set(question, { order: Date.now(), type, text, options });
      batch.update(roomRef(db, code), {
        live: { questionId: question.id, type, text, options, open: true, showResult: false },
      });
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
