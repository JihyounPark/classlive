export type AnswerValue = string | number;

/** 학생에게 보이는 문제 */
export interface QuestionBody {
  type: 'choice' | 'scale' | 'short';
  text: string;
  /** choice는 보기, scale은 [1점의 뜻, 5점의 뜻], short는 빈 목록 */
  options: string[];
}

/** 선생님이 새로 쓴 문제 */
export interface QuestionDraft extends QuestionBody {
  /** 객관식의 정답 보기 번호(0부터). 정답이 없는 문제는 null */
  answer: number | null;
  /** 주관식 연습에서 가상 학생이 쓸 예상 답 */
  samples: string[];
}

/** 미리 써 둔 문제. 교사만 읽는다. */
export interface SavedQuestion extends QuestionDraft {
  id: string;
  order: number;
  /** 답을 받은 적이 있다. 답을 지우면 다시 false가 된다. */
  asked: boolean;
}

/** 방과 상관없이 만들어 둔 문제. 방에는 복사해 넣으므로 고치거나 지워도 이미 만든 방은 그대로다. */
export interface LibraryQuestion extends QuestionDraft {
  id: string;
}

/** 함께 낼 문제 묶음 */
export interface QuestionGroup {
  id: string;
  title: string;
  /** 내는 순서. 지운 문제는 들어 있지 않다. */
  questionIds: string[];
}

export interface RoomEntry {
  code: string;
  title: string;
  openedAt: number;
}

/** 선생님이 만들어 둔 문제와 문제 그룹, 쓰던 방. 모두 최근 것부터 */
export interface Library {
  questions: LibraryQuestion[];
  groups: QuestionGroup[];
  rooms: RoomEntry[];
}

/** 지금 진행 중인 문제. 학생은 이것만 볼 수 있다. */
export interface LiveQuestion extends QuestionBody {
  questionId: string;
  open: boolean;
  /** 강의실 화면에도 통계를 보인다. 교수 화면에는 늘 보인다. */
  showResult: boolean;
  /** 끝낸 문제의 결과를 다시 보여 주는 중이다. 답은 받지 않는다. */
  review: boolean;
  /** 선생님이 정답을 공개한 뒤에만 들어 있다. 그 전에는 null이라 학생이 알 수 없다. */
  answer: number | null;
}

export interface Room {
  code: string;
  title: string;
  live: LiveQuestion | null;
}

/** 한 문제에 모인 답 */
export interface AnswerState {
  values: AnswerValue[];
  /** 이 문제를 휴대폰에 띄운 학생 수. 답한 학생도 센다. */
  present: number;
}

export type RoomState =
  | { status: 'loading' }
  /** 인터넷이 끊겨 아직 읽지 못함. 연결되면 저절로 이어진다. */
  | { status: 'offline' }
  /** 저절로 풀리지 않는 문제. 새로고침해야 한다. */
  | { status: 'error' }
  | { status: 'missing' }
  /** stale이면 연결이 끊겨 마지막으로 받은 내용이다. */
  | { status: 'ready'; room: Room; stale?: boolean };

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
  /** 이 문제를 보고 있다고 알린다. 이미 답했으면 아무것도 바꾸지 않는다. */
  markPresent(code: string, questionId: string): Promise<void>;
  /** 저장이 확인된 뒤에 끝난다. 마감됐으면 AnswerClosedError를 던진다. */
  submitAnswer(code: string, questionId: string, value: AnswerValue): Promise<void>;

  // 교사
  watchTeacher(onChange: (state: TeacherState) => void): Unsubscribe;
  /** 실패하면 SignInError를 던진다. */
  signInTeacher(): Promise<void>;
  signOutTeacher(): Promise<void>;
  watchLibrary(onChange: (library: Library) => void, onError: () => void): Unsubscribe;
  /** id가 없으면 새로 만든다. */
  saveLibraryQuestion(draft: QuestionDraft, id?: string): Promise<void>;
  /** 문제를 지우고, 들어 있던 그룹에서도 뺀다. */
  deleteLibraryQuestion(id: string): Promise<void>;
  /** 이미 똑같은 문제가 있으면 건너뛰고, 새로 넣은 수를 돌려준다. */
  copyToLibrary(drafts: QuestionDraft[]): Promise<number>;
  /** id가 없으면 새로 만든다. */
  saveGroup(group: Omit<QuestionGroup, 'id'>, id?: string): Promise<void>;
  /** 그룹만 지운다. 문제는 남는다. */
  deleteGroup(id: string): Promise<void>;
  /** 쓰이지 않는 번호로 방을 만들어 문제를 순서대로 넣고, 그 번호를 돌려준다. */
  createRoom(title: string, questions: QuestionDraft[]): Promise<string>;
  /** 내가 만든 방이면 쓰던 방 목록에 올린다. */
  rememberRoom(code: string): Promise<void>;
  /** 내가 만든 방이 아니면 missing으로 알린다. */
  watchOwnRoom(code: string, onChange: (state: RoomState) => void): Unsubscribe;
  watchAnswers(
    code: string,
    questionId: string,
    onChange: (state: AnswerState) => void,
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
  /** 문제 목록. 순서대로 알려 준다. */
  watchQuestions(
    code: string,
    onChange: (questions: SavedQuestion[]) => void,
    onError: () => void,
  ): Unsubscribe;
  /** 새 문제를 목록 끝에 더하고 돌려준다. */
  addQuestion(code: string, draft: QuestionDraft): Promise<SavedQuestion>;
  /** 여러 문제를 순서대로 목록 끝에 더한다. */
  addQuestions(code: string, drafts: QuestionDraft[]): Promise<void>;
  /** 문제를 고친다. 유형이나 보기가 바뀌면 받은 답이 맞지 않으므로 함께 지운다. */
  updateQuestion(code: string, question: SavedQuestion, draft: QuestionDraft): Promise<void>;
  /** 문제와 받은 답을 지운다. */
  deleteQuestion(code: string, questionId: string): Promise<void>;
  /** 두 문제의 순서를 맞바꾼다. */
  swapQuestions(code: string, a: SavedQuestion, b: SavedQuestion): Promise<void>;
  /** 이 문제의 답을 받기 시작한다. showResult는 강의실 화면에도 통계를 보일지 정한다. */
  startQuestion(code: string, question: SavedQuestion, showResult: boolean): Promise<void>;
  /** 끝낸 문제의 결과를 강의실 화면에 띄운다. 답은 받지 않는다. */
  reviewQuestion(code: string, question: SavedQuestion): Promise<void>;
  /** 서버에 있는 답의 수. questionId가 없으면 방 전체를 센다. */
  countAnswers(code: string, questionId?: string): Promise<number>;
  /** 방의 답과 숨긴 단어를 모두 지운다. 문제는 남는다. */
  clearAnswers(code: string): Promise<void>;
  /** 답, 문제, 방 순서로 지운다. 되돌릴 수 없다. */
  deleteRoom(code: string): Promise<void>;
  updateLive(
    code: string,
    change: Partial<Pick<LiveQuestion, 'open' | 'showResult' | 'answer'>>,
  ): Promise<void>;
  /** 진행 중인 문제를 내린다. 받은 답은 남는다. */
  endQuestion(code: string): Promise<void>;
}

/** 방 하나를 진행하는 데 필요한 부분. 연습 화면은 이것만 가상으로 바꿔 끼운다. */
export type RoomBackend = Pick<
  QuizBackend,
  | 'watchOwnRoom'
  | 'watchAnswers'
  | 'watchHiddenWords'
  | 'hideWord'
  | 'showAllWords'
  | 'watchQuestions'
  | 'startQuestion'
  | 'reviewQuestion'
  | 'updateLive'
  | 'endQuestion'
>;
