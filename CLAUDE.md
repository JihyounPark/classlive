# 클래스라이브

작업 전에 PLAN.md를 읽는다. 만드는 순서(8번)의 한 단계를 PR 하나로 만든다.

- 화면 코드는 `src/data`의 `backend`와 훅만 쓴다. 저장 방식은 `QuizBackend` 구현 안에만 둔다.
- 올리기 전에 `npm test`, `npm run build`, `npm run e2e`를 순서대로 실행한다. e2e는 `dist`와 가상 서버용 `dist-emulator`를 함께 시험하므로 빌드가 먼저다. Java가 필요하다.
- `firestore.rules`를 바꾸면 사용자가 Firebase 콘솔에 다시 붙여 넣어야 한다. 바꾸기 전에 확인을 받는다.
- 화면 문구는 한국어로, 오류는 사용자가 할 일을 알려 주게 쓴다.
