import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from '../../firebase-config';

/** 자동 시험용 빌드(`--mode emulator`)에서만 참. 공개용 빌드에는 이 분기가 남지 않는다. */
export const USE_EMULATOR = import.meta.env.MODE === 'emulator';

export interface Client {
  auth: Auth;
  db: Firestore;
}

function connect(name: string): Client {
  const app = initializeApp(
    USE_EMULATOR ? { apiKey: 'demo', projectId: 'demo-classlive' } : firebaseConfig,
    name,
  );
  const client = { auth: getAuth(app), db: getFirestore(app) };
  if (USE_EMULATOR) {
    connectAuthEmulator(client.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(client.db, '127.0.0.1', 8080);
  }
  return client;
}

function once(name: string): () => Client {
  let client: Client | undefined;
  return () => (client ??= connect(name));
}

// 앱을 둘로 나눠 로그인 정보를 따로 둔다. 선생님이 같은 브라우저에서 학생 화면을 열어도
// 서로의 로그인을 덮어쓰지 않는다.
export const studentClient = once('student');
export const teacherClient = once('teacher');
