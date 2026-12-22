export type AnswerValue = string | number;

/** 선생님이 새로 쓴 문제 */
export interface QuestionDraft {
  type: 'choice' | 'scale' | 'short';
  text: string;
  /** choice는 보기, scale은 [1점의 뜻, 5점의 뜻], short는 빈 목록 */
  options: string[];
}

/** 지금 진행 중인 문제. 학생은 이것만 볼 수 있다. */
export interface LiveQuestion extends QuestionDraft {
  questionId: string;
  open: boolean;
  showResult: boolean;
}

export interface Room {
  code: string;
  title: string;
  live: LiveQuestion | null;
}

export type RoomState =
  | { status: 'loading' }
  /** 인터넷이 끊겨 아직 읽지 못함. 연결되면 저절로 이어진다. */
  | { status: 'offline' }
  /** 저절로 풀리지 않는 문제. 새로고침해야 한다. */
  | { status: 'error' }
  | { status: 'missing' }
  | { status: 'ready'; room: Room };

/** loading은 로그인 여부를 확인하는 중 */
export type TeacherState = { status: 'loading' | 'signedOut' | 'signedIn' };

export type Unsubscribe = () => void;

export class AnswerClosedError extends Error {
  constructor() {
    super('answer closed');
    this.name = 'AnswerClosedError';
  }
}

export class SignInError extends Error {
  constructor(readonly reason: 'cancelled' | 'popupBlocked' | 'network' | 'unknown') {
    super(`sign-in failed: ${reason}`);
    this.name = 'SignInError';
  }
}

/** 화면 코드가 데이터를 읽고 쓰는 유일한 통로 */
export interface QuizBackend {
  // 학생
  watchRoom(code: string, onChange: (state: RoomState) => void): Unsubscribe;
  watchMyAnswer(
    code: string,
    questionId: string,
    onChange: (value: AnswerValue | null) => void,
  ): Unsubscribe;
  /** 저장이 확인된 뒤에 끝난다. 마감됐으면 AnswerClosedError를 던진다. */
  submitAnswer(code: string, questionId: string, value: AnswerValue): Promise<void>;

  // 교사
  watchTeacher(onChange: (state: TeacherState) => void): Unsubscribe;
  /** 실패하면 SignInError를 던진다. */
  signInTeacher(): Promise<void>;
  signOutTeacher(): Promise<void>;
  /** 쓰이지 않는 번호로 방을 만들고 그 번호를 돌려준다. */
  createRoom(title: string): Promise<string>;
  /** 내가 만든 방이 아니면 missing으로 알린다. */
  watchOwnRoom(code: string, onChange: (state: RoomState) => void): Unsubscribe;
  watchAnswers(
    code: string,
    questionId: string,
    onChange: (values: AnswerValue[]) => void,
    onError: () => void,
  ): Unsubscribe;
  /** 화면에서 숨긴 답. 새로고침해도 남는다. */
  watchHiddenWords(
    code: string,
    questionId: string,
    onChange: (words: string[]) => void,
    onError: () => void,
  ): Unsubscribe;
  hideWord(code: string, questionId: string, word: string): Promise<void>;
  showAllWords(code: string, questionId: string): Promise<void>;
  /** 문제를 저장하고 바로 답을 받기 시작한다. */
  startQuestion(code: string, draft: QuestionDraft): Promise<void>;
  updateLive(
    code: string,
    change: Partial<Pick<LiveQuestion, 'open' | 'showResult'>>,
  ): Promise<void>;
  /** 진행 중인 문제를 내린다. 받은 답은 남는다. */
  endQuestion(code: string): Promise<void>;
}
