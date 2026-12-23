import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from '../../firebase-config';
import { reconnectOnWake } from './connection';

/** 자동 시험용 빌드(`--mode emulator`)에서만 참. 공개용 빌드에는 이 분기가 남지 않는다. */
export const USE_EMULATOR = import.meta.env.MODE === 'emulator';

function connect(name: string): FirebaseApp {
  return initializeApp(
    USE_EMULATOR ? { apiKey: 'demo', projectId: 'demo-classlive' } : firebaseConfig,
    name,
  );
}

function openDb(app: FirebaseApp): Firestore {
  const db = getFirestore(app);
  if (USE_EMULATOR) connectFirestoreEmulator(db, '127.0.0.1', 8080);
  reconnectOnWake(db);
  return db;
}

function once<T>(create: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= create());
}

// 학생 쪽은 로그인 기능을 아예 켜지 않는다. 선생님과 앱을 나눠, 선생님이 같은 브라우저에서
// 학생 화면을 열어도 학생으로 답하게 한다.
export const studentDb = once(() => openDb(connect('student')));

export const teacherClient = once((): { auth: Auth; db: Firestore } => {
  const app = connect('teacher');
  const auth = getAuth(app);
  if (USE_EMULATOR) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  return { auth, db: openDb(app) };
});
