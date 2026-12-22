import type { FirebaseOptions } from 'firebase/app';

/** Firebase 콘솔의 웹 앱 설정값. 공개돼도 되는 값이고, 데이터는 firestore.rules가 지킨다. */
export const firebaseConfig: FirebaseOptions = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
};
