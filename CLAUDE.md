# 클래스라이브

작업 전에 PLAN.md를 읽는다. 만드는 순서(8번)의 한 단계를 PR 하나로 만든다.

- 화면 코드는 `src/data`의 `backend`와 훅만 쓴다. 저장 방식은 `QuizBackend` 구현 안에만 둔다.
- 올리기 전에 `npm test`, `npm run build`, `npm run e2e`를 순서대로 실행한다. e2e는 `dist`를 시험하므로 빌드가 먼저다.
- 화면 문구는 한국어로, 오류는 사용자가 할 일을 알려 주게 쓴다.
